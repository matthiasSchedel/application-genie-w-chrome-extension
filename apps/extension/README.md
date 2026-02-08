# Application Genie Chrome Extension

## Quick Start

### Option 1: Development Mode (Recommended for development)

1. **Build and start dev server:**
   ```bash
   npm run dev
   ```
   This will start the Plasmo dev server and watch for changes.

2. **Load the extension in Chrome:**
   - Open Chrome and navigate to `chrome://extensions/`
   - **Enable "Developer mode"** (toggle switch in the top right corner)
   - Click **"Load unpacked"** button
   - Navigate to and select this directory:
     ```
     apps/extension/.plasmo/chrome-mv3-dev
     ```
   - The extension should now appear in your extensions list with a reload icon

3. **Access the extension:**
   - Click the **puzzle piece icon** (🧩) in Chrome's toolbar
   - Find "Application Genie" and click the **pin icon** (📌) to keep it visible
   - Click the "Application Genie" icon to open the popup

### Option 2: Production Build

1. **Build the extension:**
   ```bash
   npm run build
   ```

2. **Load the extension:**
   - Open `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select: `apps/extension/build/chrome-mv3-prod`

## Important Notes

⚠️ **Chrome extensions do NOT automatically attach to the browser** - you must manually load them using the steps above.

## Troubleshooting

### Extension not appearing after loading
- Make sure you selected the correct directory (`.plasmo/chrome-mv3-dev` for dev or `build/chrome-mv3-prod` for production)
- Check that Developer mode is enabled
- Look for any error messages in `chrome://extensions/`

### Popup not opening when clicking extension icon
- Make sure the extension is loaded and enabled (toggle should be ON)
- Try clicking the extension icon in the toolbar (not just the puzzle piece menu)
- Check the browser console for errors: Right-click extension icon → "Inspect popup"

### Content script not working
- Refresh the page after loading the extension
- Make sure you're on a regular webpage (not `chrome://` or `chrome-extension://` pages)
- Check the browser console for errors

### Extension needs reloading after code changes
- In development mode: Click the reload icon (🔄) next to the extension in `chrome://extensions/`
- Or reload the extension manually

### "Could not connect to the page" error
- Refresh the current webpage
- Make sure the content script is loaded (check `chrome://extensions/` → Application Genie → "Inspect views: service worker")

## Prerequisites

- The web app must be running at `http://localhost:3000`
- You must be logged in to the web app before using the extension
- Chrome browser (Chromium-based browsers should also work)

## Development Commands

```bash
npm run dev      # Start development server with hot reload
npm run build    # Build for production
npm run clean    # Clean build artifacts
```
