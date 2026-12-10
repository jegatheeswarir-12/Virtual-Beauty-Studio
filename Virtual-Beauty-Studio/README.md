# Virtual Beauty Studio

A web-based Virtual Beauty Studio allowing users to try on virtual makeup using AI and Computer Vision (MediaPipe Face Mesh).

## Features
- **Real-time Face Tracking**: 468 facial landmarks detection.
- **Virtual Makeup**: Lipstick, Blush, and Eye Shadow.
- **Customization**: Adjust colors and intensity.
- **Compare Mode**: Hold the 👁️ button to see original vs makeup.
- **Screenshot**: Save your look instantly.

## Setup Instructions

### Local Development
1. Clone the repository.
2. Open `index.html` in your browser.
3. Grant camera permissions.

**Note**: For best performance and to avoid CORS issues with some assets (though not used currently), it is recommended to run a local server:
```bash
# internal python server
python3 -m http.server
```
Then open `http://localhost:8000`.

### Deployment (GitHub Pages)
This project is static (HTML/CSS/JS) and ready for GitHub Pages.
1. Upload files to a GitHub Repository.
2. Navigate to **Settings > Pages**.
3. Select **Source: Deploy from branch** and choose `main` / `root`.
4. Your site will be live!

## Tech Stack
- HTML5, CSS3 (Glassmorphism UI)
- Vanilla JavaScript
- MediaPipe Face Mesh (via CDN)
