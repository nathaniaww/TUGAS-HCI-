# CyberCo.Op - Cyber Security Learning Platform

A modern, HCI-focused educational website for learning and discussing cybersecurity topics.

## Features

- **Learning Articles**: Browse articles on various cybersecurity topics with filtering and search
- **Article Reading**: Clean reading experience with progress tracking
- **Discussion Forum**: Comment, edit, and delete discussions per article
- **HCI Design**: Implements all 10 Nielsen Heuristics for optimal user experience

## Technology Stack

- **Frontend**: HTML, CSS, Vanilla JavaScript
- **Backend**: Python Flask
- **No heavy frameworks** - Simple, readable, well-commented code

## Installation

1. Install Python dependencies:
```bash
pip install -r requirements.txt
```

2. Run the Flask application:
```bash
python app.py
```

3. Open your browser and navigate to:
```
http://localhost:5000
```

## Project Structure

```
CyberCoop/
├── app.py                 # Flask backend application
├── requirements.txt       # Python dependencies
├── templates/             # HTML templates
│   ├── index.html        # Article listing page
│   ├── article.html      # Article detail page
│   └── help.html         # Help and documentation
└── static/
    ├── css/
    │   └── style.css     # Main stylesheet
    └── js/
        ├── main.js       # Main page JavaScript
        └── article.js    # Article page JavaScript
```

## HCI Heuristics Implementation

✅ **Visibility of System Status**: Loading indicators, active filter highlighting
✅ **Match Between System and Real World**: Simple language, friendly explanations
✅ **User Control and Freedom**: Undo delete, cancel actions, clear navigation
✅ **Consistency and Standards**: Consistent colors, typography, button styles
✅ **Error Prevention**: Disabled submit on empty input, confirmation dialogs
✅ **Recognition Rather Than Recall**: Visible tags, navigation, icons with labels
✅ **Flexibility and Efficiency**: Keyboard shortcuts (Ctrl+K), quick filtering
✅ **Aesthetic and Minimalist Design**: Clean cyber-themed design, limited colors
✅ **Error Recovery**: Clear error messages with suggestions
✅ **Help and Documentation**: Dedicated help page with tooltips

## Usage

- **Search**: Use the search box or press `Ctrl+K` to quickly search articles
- **Filter**: Click tag buttons to filter articles by topic
- **Read**: Click any article card to read the full article
- **Discuss**: Scroll to the discussion section to post and manage comments
- **Help**: Visit the Help page for detailed usage instructions

## License

Educational project for HCI evaluation.

