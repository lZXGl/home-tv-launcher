#!/usr/bin/env python3
"""Smoke & unit tests for TV Launcher backend API."""

import json
import os
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
PORT = 18765


def fetch_json(path: str) -> dict:
    with urllib.request.urlopen(f"http://127.0.0.1:{PORT}{path}", timeout=3) as resp:
        assert resp.status == 200, f"Expected 200 for {path}, got {resp.status}"
        return json.loads(resp.read().decode("utf-8"))


def main():
    env = os.environ.copy()
    env["TV_LAUNCHER_PORT"] = str(PORT)
    proc = subprocess.Popen(
        [sys.executable, str(BASE_DIR / "server.py")],
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
    )
    try:
        # Wait for server startup
        for _ in range(30):
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/", timeout=1) as resp:
                    if resp.status == 200:
                        break
            except Exception:
                time.sleep(0.1)
        else:
            raise RuntimeError("TV Launcher server did not start in time")

        cfg = fetch_json("/api/config")
        assert "apps" in cfg and len(cfg["apps"]) >= 3, "Missing apps in /api/config"

        stats = fetch_json("/api/stats")
        assert "cpu_percent" in stats and "ram_total_gb" in stats, "Missing keys in /api/stats"
        assert stats["ram_total_gb"] > 0, "Invalid ram_total_gb"

        files = fetch_json("/api/files")
        assert "entries" in files and "path" in files, "Missing keys in /api/files"

        iptv = fetch_json("/api/iptv")
        assert "channels" in iptv, "Missing channels in /api/iptv"

        print("ALL TV LAUNCHER BACKEND TESTS PASSED")
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=3)
        except subprocess.TimeoutExpired:
            proc.kill()


if __name__ == "__main__":
    main()
