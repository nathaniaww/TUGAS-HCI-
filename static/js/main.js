// ============================================
// CyberCo.Op - Main JavaScript
// Handles article listing, filtering, and search
// ============================================

// Global state
let allArticles = [];
let currentTagFilter = 'all';
let currentSearchQuery = '';

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

async function initializeApp() {
    // Load articles
    await loadArticles();
    
    // Setup event listeners
    setupSearch();
    setupTagFilter();
    setupKeyboardShortcuts();
    
    // Extract and display unique tags
    extractAndDisplayTags();
}

// Load articles from API
async function loadArticles() {
    showLoading(true);
    
    try {
        const response = await fetch('/api/articles');
        allArticles = await response.json();
        displayArticles(allArticles);
    } catch (error) {
        showError('Failed to load articles. Please refresh the page.');
        console.error('Error loading articles:', error);
    } finally {
        showLoading(false);
    }
}

// Display articles in the container
function displayArticles(articles) {
    const container = document.getElementById('articlesContainer');
    const emptyState = document.getElementById('emptyState');
    
    if (articles.length === 0) {
        container.style.display = 'none';
        emptyState.style.display = 'block';
        return;
    }
    
    container.style.display = 'grid';
    emptyState.style.display = 'none';
    
    container.innerHTML = articles.map(article => createArticleCard(article)).join('');
    
    // Add click handlers to article cards
    container.querySelectorAll('.article-card').forEach(card => {
        card.addEventListener('click', (e) => {
            const articleId = card.dataset.articleId;
            window.location.href = `/article/${articleId}`;
        });
    });
}

// Create article card HTML
function createArticleCard(article) {
    return `
        <div class="article-card" data-article-id="${article.id}">
            <h3>${escapeHtml(article.title)}</h3>
            <p>${escapeHtml(article.description)}</p>
            <div class="article-card-footer">
                <span class="difficulty-badge difficulty-${article.difficulty.toLowerCase()}">
                    ${escapeHtml(article.difficulty)}
                </span>
                <div class="article-tags">
                    ${article.tags.map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('')}
                </div>
            </div>
        </div>
    `;
}

// Extract unique tags and display filter buttons
function extractAndDisplayTags() {
    const allTags = new Set();
    allArticles.forEach(article => {
        article.tags.forEach(tag => allTags.add(tag));
    });
    
    const tagsContainer = document.getElementById('tagsContainer');
    const existingButtons = tagsContainer.querySelectorAll('.tag-btn:not([data-tag="all"])');
    existingButtons.forEach(btn => btn.remove());
    
    // Add tag buttons (sorted alphabetically)
    Array.from(allTags).sort().forEach(tag => {
        const btn = document.createElement('button');
        btn.className = 'tag-btn';
        btn.dataset.tag = tag;
        btn.textContent = tag;
        btn.setAttribute('aria-label', `Filter by ${tag}`);
        btn.addEventListener('click', () => filterByTag(tag));
        tagsContainer.appendChild(btn);
    });
}

// Setup search functionality
function setupSearch() {
    const searchInput = document.getElementById('searchInput');
    
    // Real-time search as user types
    searchInput.addEventListener('input', (e) => {
        currentSearchQuery = e.target.value.toLowerCase().trim();
        filterArticles();
    });
    
    // Clear search on Escape
    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            searchInput.value = '';
            currentSearchQuery = '';
            filterArticles();
        }
    });
}

// Setup tag filtering
function setupTagFilter() {
    const allTagsBtn = document.querySelector('[data-tag="all"]');
    if (allTagsBtn) {
        allTagsBtn.addEventListener('click', () => filterByTag('all'));
    }
}

// Filter articles by tag
function filterByTag(tag) {
    currentTagFilter = tag;
    
    // Update active state of tag buttons
    document.querySelectorAll('.tag-btn').forEach(btn => {
        if (btn.dataset.tag === tag) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    
    filterArticles();
}

// Filter articles based on current filters
async function filterArticles() {
    showLoading(true);
    
    try {
        const params = new URLSearchParams();
        if (currentTagFilter && currentTagFilter !== 'all') {
            params.append('tag', currentTagFilter);
        }
        if (currentSearchQuery) {
            params.append('search', currentSearchQuery);
        }
        
        const url = `/api/articles${params.toString() ? '?' + params.toString() : ''}`;
        const response = await fetch(url);
        const filteredArticles = await response.json();
        
        displayArticles(filteredArticles);
    } catch (error) {
        showError('Failed to filter articles. Please try again.');
        console.error('Error filtering articles:', error);
    } finally {
        showLoading(false);
    }
}

// Setup keyboard shortcuts
function setupKeyboardShortcuts() {
    // Ctrl+K to focus search
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            const searchInput = document.getElementById('searchInput');
            searchInput.focus();
            searchInput.select();
        }
    });
}

// Show/hide loading indicator
function showLoading(show) {
    const indicator = document.getElementById('loadingIndicator');
    const container = document.getElementById('articlesContainer');
    
    if (show) {
        indicator.style.display = 'block';
        container.style.display = 'none';
    } else {
        indicator.style.display = 'none';
    }
}

// Show error message
function showError(message) {
    // Simple error display - could be enhanced with a toast notification
    const container = document.getElementById('articlesContainer');
    container.innerHTML = `
        <div class="empty-state" style="display: block;">
            <p style="color: var(--error-color);">${escapeHtml(message)}</p>
        </div>
    `;
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

