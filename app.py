from flask import Flask, render_template, request, jsonify
import json
from datetime import datetime
from pathlib import Path

app = Flask(__name__)

# Paths for article data
BASE_DIR = Path(__file__).parent
ARTICLES_DIR = BASE_DIR / "data" / "articles"


def load_articles():
    """Load articles from JSON files in data/articles/*.json."""
    articles = []
    if ARTICLES_DIR.exists():
        for path in sorted(ARTICLES_DIR.glob("*.json")):
            with path.open(encoding="utf-8") as f:
                articles.append(json.load(f))
    return articles


# Articles are now sourced from per-file JSON under data/articles/
ARTICLES = load_articles()

# In-memory storage for comments (in production, use a database)
COMMENTS = {}

@app.route('/')
def index():
    """Home page with article list"""
    return render_template('index.html', articles=ARTICLES)

@app.route('/article/<int:article_id>')
def article_detail(article_id):
    """Article detail page"""
    article = next((a for a in ARTICLES if a['id'] == article_id), None)
    if not article:
        return "Article not found", 404
    
    # Get comments for this article
    article_comments = COMMENTS.get(article_id, [])
    return render_template('article.html', article=article, comments=article_comments)

@app.route('/help')
def help_page():
    """Help and documentation page"""
    return render_template('help.html')

@app.route('/api/articles', methods=['GET'])
def get_articles():
    """API endpoint for articles with filtering"""
    tag_filter = request.args.get('tag')
    search_query = request.args.get('search', '').lower()
    
    filtered_articles = ARTICLES
    
    # Filter by tag
    if tag_filter:
        filtered_articles = [a for a in filtered_articles if tag_filter in a['tags']]
    
    # Search by title
    if search_query:
        filtered_articles = [a for a in filtered_articles if search_query in a['title'].lower()]
    
    return jsonify(filtered_articles)

@app.route('/api/article/<int:article_id>/comments', methods=['GET'])
def get_comments(article_id):
    """Get comments for an article"""
    comments = COMMENTS.get(article_id, [])
    return jsonify(comments)

@app.route('/api/article/<int:article_id>/comments', methods=['POST'])
def add_comment(article_id):
    """Add a new comment"""
    data = request.json
    username = data.get('username', 'Anonymous')
    content = data.get('content', '').strip()
    
    if not content:
        return jsonify({'error': 'Comment cannot be empty'}), 400
    
    if article_id not in COMMENTS:
        COMMENTS[article_id] = []
    
    comment = {
        'id': len(COMMENTS[article_id]) + 1,
        'username': username,
        'content': content,
        'timestamp': datetime.now().isoformat()
    }
    
    COMMENTS[article_id].append(comment)
    return jsonify(comment), 201

@app.route('/api/article/<int:article_id>/comments/<int:comment_id>', methods=['PUT'])
def update_comment(article_id, comment_id):
    """Update a comment"""
    if article_id not in COMMENTS:
        return jsonify({'error': 'Article not found'}), 404
    
    comments = COMMENTS[article_id]
    comment = next((c for c in comments if c['id'] == comment_id), None)
    
    if not comment:
        return jsonify({'error': 'Comment not found'}), 404
    
    data = request.json
    content = data.get('content', '').strip()
    
    if not content:
        return jsonify({'error': 'Comment cannot be empty'}), 400
    
    comment['content'] = content
    comment['edited'] = True
    return jsonify(comment)

@app.route('/api/article/<int:article_id>/comments/<int:comment_id>', methods=['DELETE'])
def delete_comment(article_id, comment_id):
    """Delete a comment"""
    if article_id not in COMMENTS:
        return jsonify({'error': 'Article not found'}), 404
    
    comments = COMMENTS[article_id]
    comment = next((c for c in comments if c['id'] == comment_id), None)
    
    if not comment:
        return jsonify({'error': 'Comment not found'}), 404
    
    comments.remove(comment)
    return jsonify({'message': 'Comment deleted successfully'})

if __name__ == '__main__':
    app.run(debug=True, port=5000)

