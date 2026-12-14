#!/usr/bin/env bash
# Closes any active foreground media app cleanly (no background zombies)
# and returns focus to the TV Launcher.
set -u

# Notify backend to terminate tracked child process first
curl -s -X POST http://127.0.0.1:8765/api/action \
  -H 'Content-Type: application/json' \
  -d '{"action":"go_home"}' >/dev/null 2>&1 || true

# Ensure Flatpak, Electron, Firefox, mpv, and secondary Chromium windows exit completely
flatpak kill org.jellyfin.JellyfinDesktop 2>/dev/null || true
flatpak kill rocks.shy.VacuumTube 2>/dev/null || true
pkill -f "jellyfinmediaplayer|jellyfindesktop" 2>/dev/null || true
pkill -f "youtube-music" 2>/dev/null || true
pkill -f "VacuumTube|vacuumtube" 2>/dev/null || true
pkill -x "mpv" 2>/dev/null || true
sleep 0.1
pkill -9 -x "mpv" 2>/dev/null || true
pkill -f "firefox" 2>/dev/null || true
pkill -x "xfce4-terminal" 2>/dev/null || true
pkill -f "gnome-terminal-server" 2>/dev/null || true
pkill -f "chromium-ytm|chromium-yt-tv|chromium-shortcut|chromium-jellyfin" 2>/dev/null || true

# Bring TV Launcher Chromium window to front and focus it
sleep 0.15
LAUNCHER_WID=$(wmctrl -lx | awk 'tolower($0) ~ /home tv|127\.0\.0\.1:8765|tv-launcher/ {print $1; exit}')
if [ -n "${LAUNCHER_WID:-}" ]; then
  wmctrl -i -a "$LAUNCHER_WID" 2>/dev/null || true
  xdotool windowactivate --sync "$LAUNCHER_WID" 2>/dev/null || true
fi
