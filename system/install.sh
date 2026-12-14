#!/usr/bin/env bash
# Installs HOME TV Launcher X11 session, Openbox dependencies, and remote toggle service.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(dirname "$SCRIPT_DIR")"

echo "[1/4] Installing lightweight X11 & media dependencies..."
sudo apt-get update -qq
sudo apt-get install -y -qq openbox picom unclutter xdotool wmctrl mpv xfce4-terminal python3-gi gir1.2-gtk-3.0

echo "[2/4] Installing TV Mode Xsession & session scripts..."
chmod +x "$REPO_DIR/server.py" "$REPO_DIR"/scripts/*.sh "$REPO_DIR"/scripts/*.py
sudo install -m 644 "$SCRIPT_DIR/tv-mode.desktop" /usr/share/xsessions/tv-mode.desktop
sudo install -m 755 "$SCRIPT_DIR/tv-session-start" /usr/local/bin/tv-session-start
sudo install -m 755 "$SCRIPT_DIR/tv-session-switch" /usr/local/bin/tv-session-switch
sudo install -m 755 "$SCRIPT_DIR/tv-remote-toggle.py" /usr/local/bin/tv-remote-toggle.py
sudo install -m 644 "$SCRIPT_DIR/tv-remote-toggle.service" /etc/systemd/system/tv-remote-toggle.service

echo "[3/4] Enabling headless <-> TV Mode remote toggle service..."
sudo systemctl daemon-reload
sudo systemctl enable --now tv-remote-toggle.service

echo "[4/4] Done! Switch to TV Mode anytime with:"
echo "  sudo /usr/local/bin/tv-session-switch tv"
