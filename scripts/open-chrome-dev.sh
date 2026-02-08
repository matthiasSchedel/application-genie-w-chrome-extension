#!/usr/bin/env bash
#
# Opens a dedicated Chrome dev instance with the extension auto-loaded.
# Uses a separate profile so it doesn't interfere with your regular Chrome.
#
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
EXT_SRC="$ROOT_DIR/apps/extension"
PROD_BUILD="$EXT_SRC/build/chrome-mv3-prod"
DEV_BUILD="$EXT_SRC/build/chrome-mv3-dev"
CHROME_DATA_DIR="${HOME}/.application-genie-chrome-dev"
APP_URL="${APP_URL:-http://localhost:3000}"

# ── Resolve Chrome binary ──────────────────────────────────────────────
# Regular Google Chrome does NOT support --load-extension (silently ignores it).
# We prefer browsers that DO support it, in this order:
#   1. Chrome Canary  (supports --load-extension)
#   2. Chromium        (supports --load-extension)
#   3. Google Chrome   (fallback — will need manual extension load)
CHROME_BIN=""
SUPPORTS_LOAD_EXT=false

if [[ "$OSTYPE" == darwin* ]]; then
  # Canary supports --load-extension
  canary="/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary"
  if [[ -x "$canary" ]]; then
    CHROME_BIN="$canary"
    SUPPORTS_LOAD_EXT=true
  fi
  # Chromium supports --load-extension
  if [[ -z "$CHROME_BIN" ]]; then
    chromium="/Applications/Chromium.app/Contents/MacOS/Chromium"
    if [[ -x "$chromium" ]]; then
      CHROME_BIN="$chromium"
      SUPPORTS_LOAD_EXT=true
    fi
  fi
  # Regular Chrome does NOT support --load-extension
  if [[ -z "$CHROME_BIN" ]]; then
    chrome="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
    if [[ -x "$chrome" ]]; then
      CHROME_BIN="$chrome"
      SUPPORTS_LOAD_EXT=false
    fi
  fi
else
  # On Linux, chromium supports --load-extension
  for bin in chromium-browser chromium; do
    if command -v "$bin" &>/dev/null; then
      CHROME_BIN="$bin"
      SUPPORTS_LOAD_EXT=true
      break
    fi
  done
  # Regular chrome does NOT
  if [[ -z "$CHROME_BIN" ]]; then
    for bin in google-chrome google-chrome-stable; do
      if command -v "$bin" &>/dev/null; then
        CHROME_BIN="$bin"
        SUPPORTS_LOAD_EXT=false
        break
      fi
    done
  fi
fi

if [[ -z "$CHROME_BIN" ]]; then
  echo "❌ Could not find Chrome or Chromium."
  echo "   Install one of: Chrome Canary, Chromium, or Google Chrome."
  exit 1
fi

echo "🌐 Using: $(basename "$CHROME_BIN")"

if [[ "$SUPPORTS_LOAD_EXT" == false ]]; then
  echo "⚠️  Regular Google Chrome does not support --load-extension."
  echo "   For auto-loading, install Chrome Canary or Chromium:"
  echo "     brew install --cask google-chrome-canary"
  echo "     # or: brew install --cask chromium"
  echo ""
fi

# ── Build extension if needed ──────────────────────────────────────────
EXT_DIR=""
if [[ -d "$DEV_BUILD" ]]; then
  EXT_DIR="$DEV_BUILD"
elif [[ -d "$PROD_BUILD" ]]; then
  EXT_DIR="$PROD_BUILD"
else
  echo "📦 Extension not built yet. Building..."
  cd "$EXT_SRC"
  pnpm build
  if [[ -d "$PROD_BUILD" ]]; then
    EXT_DIR="$PROD_BUILD"
  else
    echo "❌ Extension build failed."
    exit 1
  fi
fi

# ── Kill any existing dev Chrome using this profile ────────────────────
if [[ -f "$CHROME_DATA_DIR/chrome_pid" ]]; then
  OLD_PID=$(cat "$CHROME_DATA_DIR/chrome_pid" 2>/dev/null || true)
  if [[ -n "$OLD_PID" ]] && kill -0 "$OLD_PID" 2>/dev/null; then
    echo "🔄 Closing previous dev Chrome (PID $OLD_PID)..."
    kill "$OLD_PID" 2>/dev/null || true
    sleep 2
  fi
fi

# ── Clean stale extension state from profile ────────────────────────────
# Only for auto-load browsers (Canary/Chromium). Chrome caches extension data
# in the profile. When extension builds change (different hashes), stale data
# can prevent the extension from loading.
# For regular Chrome, DON'T clean — the manually loaded extension lives there.
if [[ "$SUPPORTS_LOAD_EXT" == true ]]; then
  if [[ -d "$CHROME_DATA_DIR/Default/Extensions" ]]; then
    rm -rf "$CHROME_DATA_DIR/Default/Extensions"
    echo "🧹 Cleared stale extension cache from profile"
  fi
  if [[ -d "$CHROME_DATA_DIR/Default/Local Extension Settings" ]]; then
    rm -rf "$CHROME_DATA_DIR/Default/Local Extension Settings"
  fi
fi

# ── Pre-seed developer mode & extension pinning in profile preferences ──
mkdir -p "$CHROME_DATA_DIR/Default"
PREFS_FILE="$CHROME_DATA_DIR/Default/Preferences"
# Always re-write preferences to ensure developer mode + pinning are set
cat > "$PREFS_FILE" << 'PREFS'
{
  "extensions": {
    "ui": {
      "developer_mode": true
    },
    "pinned_extensions": ["all"]
  },
  "browser": {
    "has_seen_welcome_page": true,
    "check_default_browser": false
  },
  "profile": {
    "default_content_setting_values": {}
  }
}
PREFS

echo ""
echo "🚀 Opening Chrome with Application Genie extension"
echo "   Extension: $EXT_DIR"
echo "   Profile:   $CHROME_DATA_DIR"
echo "   App URL:   $APP_URL"
echo ""

# ── Validate extension dir has a manifest ─────────────────────────────
if [[ ! -f "$EXT_DIR/manifest.json" ]]; then
  echo "❌ No manifest.json found in $EXT_DIR"
  echo "   Try rebuilding: cd apps/extension && pnpm build"
  exit 1
fi

# ── Launch Chrome ──────────────────────────────────────────────────────
CHROME_LOG="$CHROME_DATA_DIR/chrome_stderr.log"

if [[ "$SUPPORTS_LOAD_EXT" == true ]]; then
  # Browser supports --load-extension (Canary / Chromium)
  "$CHROME_BIN" \
    --user-data-dir="$CHROME_DATA_DIR" \
    --load-extension="$EXT_DIR" \
    --no-first-run \
    --no-default-browser-check \
    --enable-logging=stderr \
    "$APP_URL" \
    2>"$CHROME_LOG" &
else
  # Regular Chrome — cannot auto-load; open chrome://extensions as a tab
  # so the user can click "Load unpacked" on first use.
  # After the first manual load, Chrome remembers the extension in the profile.
  MARKER="$CHROME_DATA_DIR/.ext_loaded_once"
  if [[ -f "$MARKER" ]]; then
    # Extension was loaded before in this profile — just open the app
    "$CHROME_BIN" \
      --user-data-dir="$CHROME_DATA_DIR" \
      --no-first-run \
      --no-default-browser-check \
      --enable-logging=stderr \
      "$APP_URL" \
      2>"$CHROME_LOG" &
  else
    # First run — open chrome://extensions so the user can load the extension
    "$CHROME_BIN" \
      --user-data-dir="$CHROME_DATA_DIR" \
      --no-first-run \
      --no-default-browser-check \
      --enable-logging=stderr \
      "chrome://extensions" \
      "$APP_URL" \
      2>"$CHROME_LOG" &
    touch "$MARKER"
  fi
fi

CHROME_PID=$!
echo "$CHROME_PID" > "$CHROME_DATA_DIR/chrome_pid"
disown "$CHROME_PID"

echo "✅ Chrome dev instance launched (PID $CHROME_PID)"
echo ""

if [[ "$SUPPORTS_LOAD_EXT" == true ]]; then
  echo "   Extension auto-loaded via --load-extension flag."
  echo ""
  echo "   💡 If the extension icon doesn't appear in the toolbar:"
  echo "      1. Click the puzzle piece icon (Extensions) in Chrome toolbar"
  echo "      2. Find 'Application Genie' and click the pin icon"
else
  echo "   ⚠️  Regular Chrome cannot auto-load extensions."
  echo "   📌 First time only — load the extension manually:"
  echo "      1. In the chrome://extensions tab, enable 'Developer mode' (top right)"
  echo "      2. Click 'Load unpacked'"
  echo "      3. Select: $EXT_DIR"
  echo "      4. Pin the extension in the toolbar"
  echo ""
  echo "   Chrome remembers loaded extensions, so you only need to do this once."
  echo "   After rebuilding, click the reload icon (🔄) on chrome://extensions."
  echo ""
  echo "   💡 For auto-loading, install Chrome Canary:"
  echo "      brew install --cask google-chrome-canary"
fi
echo ""
echo "   📋 Chrome logs: $CHROME_LOG"
