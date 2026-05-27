#!/bin/bash
# i18n Translator — Development Startup
set -e

cd "$(dirname "$0")"

echo "==> Stopping any running instances..."
lsof -ti:5173 2>/dev/null | xargs kill -9 2>/dev/null || true
pkill -f "i18n-translator" 2>/dev/null || true
sleep 0.5

echo "==> Installing dependencies..."
npm install --silent 2>/dev/null || true

echo "==> Starting i18n Translator..."
npm run tauri dev
