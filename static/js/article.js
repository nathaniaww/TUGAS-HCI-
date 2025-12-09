// ============================================
// CyberCo.Op - Article Detail Page JavaScript
// Handles reading progress, comments, and interactions
// ============================================

// Global state
let comments = [];
let editingCommentId = null;
let deletedComment = null; // For undo functionality

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    initializeArticlePage();
});

function initializeArticlePage() {
    setupReadingProgress();
    setupCommentForm();
    loadComments();
    setupKeyboardShortcuts();
}

// Reading Progress Indicator
function setupReadingProgress() {
    const progressBar = document.getElementById('readingProgress');
    const articleContent = document.querySelector('.article-content');
    
    if (!progressBar || !articleContent) return;
    
    function updateProgress() {
        const windowHeight = window.innerHeight;
        const documentHeight = document.documentElement.scrollHeight;
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        const articleTop = articleContent.offsetTop;
        const articleHeight = articleContent.offsetHeight;
        
        // Calculate how much of the article has been scrolled
        const scrollableDistance = documentHeight - windowHeight;
        const articleScrollStart = articleTop - windowHeight;
        const articleScrollEnd = articleTop + articleHeight;
        
        let progress = 0;
        
        if (scrollTop >= articleScrollStart) {
            const scrolledInArticle = Math.min(scrollTop - articleScrollStart, articleHeight);
            progress = Math.min((scrolledInArticle / articleHeight) * 100, 100);
        }
        
        progressBar.style.width = `${progress}%`;
    }
    
    // Update on scroll
    window.addEventListener('scroll', updateProgress);
    updateProgress(); // Initial update
}

// Setup comment form
function setupCommentForm() {
    const form = document.getElementById('commentForm');
    const textarea = document.getElementById('commentContent');
    const submitBtn = document.getElementById('submitBtn');
    const errorDiv = document.getElementById('commentError');
    
    // Real-time validation - disable submit if empty
    textarea.addEventListener('input', () => {
        const isEmpty = textarea.value.trim() === '';
        submitBtn.disabled = isEmpty;
        
        // Clear error when user starts typing
        if (textarea.value.trim() && errorDiv.style.display !== 'none') {
            errorDiv.style.display = 'none';
        }
    });
    
    // Form submission
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const username = document.getElementById('username').value.trim() || 'Anonymous';
        const content = textarea.value.trim();
        
        if (!content) {
            showCommentError('Comment cannot be empty');
            return;
        }
        
        await submitComment(username, content);
    });
}

// Submit comment
async function submitComment(username, content) {
    const submitBtn = document.getElementById('submitBtn');
    const btnText = submitBtn.querySelector('.btn-text');
    const btnLoader = submitBtn.querySelector('.btn-loader');
    const textarea = document.getElementById('commentContent');
    const form = document.getElementById('commentForm');
    
    // Show loading state
    submitBtn.disabled = true;
    btnText.style.display = 'none';
    btnLoader.style.display = 'block';
    
    try {
        const response = await fetch(`/api/article/${articleId}/comments`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, content })
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to post comment');
        }
        
        const newComment = await response.json();
        
        // Reset form
        form.reset();
        submitBtn.disabled = true;
        hideCommentError();
        
        // Reload comments
        await loadComments();
        
        // Scroll to new comment
        setTimeout(() => {
            const commentElement = document.querySelector(`[data-comment-id="${newComment.id}"]`);
            if (commentElement) {
                commentElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                commentElement.style.animation = 'pulse 0.5s';
            }
        }, 100);
        
    } catch (error) {
        showCommentError(error.message || 'Failed to post comment. Please try again.');
        console.error('Error submitting comment:', error);
    } finally {
        // Reset button state
        btnText.style.display = 'block';
        btnLoader.style.display = 'none';
    }
}

// Load comments
async function loadComments() {
    const loadingIndicator = document.getElementById('commentsLoading');
    const container = document.getElementById('commentsContainer');
    const emptyState = document.getElementById('noComments');
    
    loadingIndicator.style.display = 'block';
    container.style.display = 'none';
    emptyState.style.display = 'none';
    
    try {
        const response = await fetch(`/api/article/${articleId}/comments`);
        comments = await response.json();
        
        if (comments.length === 0) {
            container.style.display = 'none';
            emptyState.style.display = 'block';
        } else {
            container.style.display = 'flex';
            emptyState.style.display = 'none';
            container.innerHTML = comments.map(comment => createCommentHTML(comment)).join('');
            
            // Setup comment action handlers
            setupCommentActions();
        }
    } catch (error) {
        showCommentError('Failed to load comments. Please refresh the page.');
        console.error('Error loading comments:', error);
    } finally {
        loadingIndicator.style.display = 'none';
    }
}

// Create comment HTML
function createCommentHTML(comment) {
    const date = new Date(comment.timestamp);
    const formattedDate = date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const editedBadge = comment.edited ? '<span style="color: var(--text-secondary); font-size: 0.8rem;">(edited)</span>' : '';
    
    return `
        <div class="comment" data-comment-id="${comment.id}">
            <div class="comment-header">
                <span class="comment-author">${escapeHtml(comment.username)}</span>
                <div class="comment-meta">
                    ${editedBadge}
                    <span>${formattedDate}</span>
                </div>
            </div>
            <div class="comment-content" data-content="${escapeHtml(comment.content)}">
                ${escapeHtml(comment.content)}
            </div>
            <div class="comment-actions">
                <button class="action-btn edit" onclick="editComment(${comment.id})" aria-label="Edit comment">
                    ✏️ Edit
                </button>
                <button class="action-btn delete" onclick="deleteComment(${comment.id})" aria-label="Delete comment">
                    🗑️ Delete
                </button>
            </div>
        </div>
    `;
}

// Setup comment action handlers
function setupCommentActions() {
    // Handlers are set via onclick in HTML for simplicity
    // Could be refactored to use event delegation
}

// Edit comment
async function editComment(commentId) {
    if (editingCommentId !== null) {
        // Cancel previous edit
        cancelEdit(editingCommentId);
    }
    
    editingCommentId = commentId;
    const commentElement = document.querySelector(`[data-comment-id="${commentId}"]`);
    const contentElement = commentElement.querySelector('.comment-content');
    const actionsElement = commentElement.querySelector('.comment-actions');
    const originalContent = contentElement.dataset.content;
    
    // Replace content with edit form
    contentElement.innerHTML = `
        <textarea class="comment-edit-textarea" rows="3">${escapeHtml(originalContent)}</textarea>
        <div class="edit-actions">
            <button class="btn-small btn-save" onclick="saveComment(${commentId})">Save</button>
            <button class="btn-small btn-cancel" onclick="cancelEdit(${commentId})">Cancel</button>
        </div>
    `;
    
    actionsElement.style.display = 'none';
    
    // Focus textarea
    const textarea = contentElement.querySelector('textarea');
    textarea.focus();
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
}

// Save edited comment
async function saveComment(commentId) {
    const commentElement = document.querySelector(`[data-comment-id="${commentId}"]`);
    const textarea = commentElement.querySelector('.comment-edit-textarea');
    const newContent = textarea.value.trim();
    
    if (!newContent) {
        alert('Comment cannot be empty');
        return;
    }
    
    try {
        const response = await fetch(`/api/article/${articleId}/comments/${commentId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ content: newContent })
        });
        
        if (!response.ok) {
            throw new Error('Failed to update comment');
        }
        
        // Reload comments
        await loadComments();
        editingCommentId = null;
        
    } catch (error) {
        alert('Failed to update comment. Please try again.');
        console.error('Error updating comment:', error);
    }
}

// Cancel edit
function cancelEdit(commentId) {
    const commentElement = document.querySelector(`[data-comment-id="${commentId}"]`);
    const contentElement = commentElement.querySelector('.comment-content');
    const actionsElement = commentElement.querySelector('.comment-actions');
    const originalContent = contentElement.dataset.content;
    
    // Restore original content
    contentElement.innerHTML = escapeHtml(originalContent);
    actionsElement.style.display = 'flex';
    
    editingCommentId = null;
}

// Delete comment with confirmation
function deleteComment(commentId) {
    const comment = comments.find(c => c.id === commentId);
    if (!comment) return;
    
    // Show confirmation dialog
    showConfirmationDialog(
        'Delete Comment',
        'Are you sure you want to delete this comment? This action can be undone.',
        () => confirmDelete(commentId),
        () => {} // Cancel does nothing
    );
}

// Confirm delete
async function confirmDelete(commentId) {
    const comment = comments.find(c => c.id === commentId);
    if (!comment) return;
    
    // Store for undo
    deletedComment = { ...comment, articleId };
    
    try {
        const response = await fetch(`/api/article/${articleId}/comments/${commentId}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            throw new Error('Failed to delete comment');
        }
        
        // Reload comments
        await loadComments();
        
        // Show undo notification
        showUndoNotification();
        
    } catch (error) {
        alert('Failed to delete comment. Please try again.');
        console.error('Error deleting comment:', error);
    }
}

// Show confirmation dialog
function showConfirmationDialog(title, message, onConfirm, onCancel) {
    const overlay = document.createElement('div');
    overlay.className = 'dialog-overlay';
    overlay.onclick = () => {
        document.body.removeChild(overlay);
        onCancel();
    };
    
    const dialog = document.createElement('div');
    dialog.className = 'confirmation-dialog';
    dialog.onclick = (e) => e.stopPropagation();
    
    dialog.innerHTML = `
        <h3 class="dialog-title">${escapeHtml(title)}</h3>
        <p class="dialog-message">${escapeHtml(message)}</p>
        <div class="dialog-actions">
            <button class="btn-cancel-dialog" onclick="this.closest('.dialog-overlay').remove()">Cancel</button>
            <button class="btn-confirm" onclick="
                const overlay = this.closest('.dialog-overlay');
                overlay.remove();
                (${onConfirm.toString()})();
            ">Delete</button>
        </div>
    `;
    
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);
    
    // Close on Escape
    const escapeHandler = (e) => {
        if (e.key === 'Escape') {
            document.body.removeChild(overlay);
            onCancel();
            document.removeEventListener('keydown', escapeHandler);
        }
    };
    document.addEventListener('keydown', escapeHandler);
}

// Show undo notification
function showUndoNotification() {
    // Simple notification - could be enhanced
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: var(--background-light);
        border: 2px solid var(--primary-color);
        border-radius: 8px;
        padding: 1rem 1.5rem;
        color: var(--text-primary);
        z-index: 3000;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
    `;
    notification.innerHTML = `
        <p>Comment deleted. <button onclick="undoDelete()" style="color: var(--primary-color); background: none; border: none; cursor: pointer; text-decoration: underline;">Undo</button></p>
    `;
    
    document.body.appendChild(notification);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
            deletedComment = null;
        }
    }, 5000);
    
    // Store reference for undo
    window.undoNotification = notification;
}

// Undo delete
async function undoDelete() {
    if (!deletedComment) return;
    
    try {
        const response = await fetch(`/api/article/${deletedComment.articleId}/comments`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                username: deletedComment.username,
                content: deletedComment.content
            })
        });
        
        if (response.ok) {
            await loadComments();
            if (window.undoNotification) {
                window.undoNotification.parentNode.removeChild(window.undoNotification);
            }
            deletedComment = null;
        }
    } catch (error) {
        console.error('Error undoing delete:', error);
    }
}

// Show comment error
function showCommentError(message) {
    const errorDiv = document.getElementById('commentError');
    errorDiv.textContent = message;
    errorDiv.style.display = 'block';
}

// Hide comment error
function hideCommentError() {
    const errorDiv = document.getElementById('commentError');
    errorDiv.style.display = 'none';
}

// Setup keyboard shortcuts
function setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        // Escape to cancel edit
        if (e.key === 'Escape' && editingCommentId !== null) {
            cancelEdit(editingCommentId);
        }
    });
}

// Escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Make functions globally accessible for onclick handlers
window.editComment = editComment;
window.saveComment = saveComment;
window.cancelEdit = cancelEdit;
window.deleteComment = deleteComment;
window.undoDelete = undoDelete;

