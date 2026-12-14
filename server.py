#!/usr/bin/env python3
"""
Lightweight 10-foot TV Launcher Backend (Python 3 stdlib only, zero pip deps).
Serves static UI and exposes REST endpoints for app launching, local media/IPTV,
live server stats, and clean TV <-> GNOME session switching.
"""

import glob
import hashlib
import json
import os
import re
import shutil
import signal
import subprocess
import threading
import time
import urllib.parse
import urllib.request
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
CONFIG_PATH = BASE_DIR / "config.json"
MPV_INPUT_CONF = BASE_DIR / "mpv" / "input.conf"
YTM_EXT_DIR = BASE_DIR / "ytm-extension"
PROFILES_DIR = BASE_DIR / "profiles"

VIDEO_EXTS = {".mp4", ".mkv", ".avi", ".mov", ".webm", ".m4v", ".ts", ".flv", ".wmv"}
AUDIO_EXTS = {".mp3", ".flac", ".ogg", ".opus", ".wav", ".m4a", ".aac"}
MEDIA_EXTS = VIDEO_EXTS | AUDIO_EXTS

HOST = "127.0.0.1"
PORT = int(os.environ.get("TV_LAUNCHER_PORT", "8765"))

_proc_lock = threading.Lock()
_active_proc = None
_active_app_id = None

_cpu_prev_total = 0
_cpu_prev_idle = 0


def load_config() -> dict:
    with open(CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def find_chromium() -> str:
    for cand in ("chromium", "chromium-browser", "google-chrome", "/snap/bin/chromium"):
        found = shutil.which(cand)
        if found:
            return found
    return "chromium"


def has_flatpak_app(app_id: str) -> bool:
    if not shutil.which("flatpak"):
        return False
    res = subprocess.run(
        ["flatpak", "info", app_id],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    return res.returncode == 0


def read_cpu_percent() -> int:
    global _cpu_prev_total, _cpu_prev_idle
    try:
        with open("/proc/stat", "r", encoding="utf-8") as f:
            parts = f.readline().split()[1:]
        vals = [int(x) for x in parts]
        idle = vals[3] + (vals[4] if len(vals) > 4 else 0)
        total = sum(vals)
        dt = total - _cpu_prev_total
        di = idle - _cpu_prev_idle
        _cpu_prev_total, _cpu_prev_idle = total, idle
        if dt <= 0:
            return 0
        return max(0, min(100, int(round(100.0 * (dt - di) / dt))))
    except Exception:
        return 0


def read_ram_stats() -> tuple[float, float, int]:
    try:
        info = {}
        with open("/proc/meminfo", "r", encoding="utf-8") as f:
            for line in f:
                if ":" in line:
                    k, v = line.split(":", 1)
                    info[k.strip()] = int(v.strip().split()[0])
        total_kb = info.get("MemTotal", 1)
        avail_kb = info.get("MemAvailable", 0)
        used_kb = max(0, total_kb - avail_kb)
        total_gb = round(total_kb / 1048576.0, 1)
        used_gb = round(used_kb / 1048576.0, 1)
        pct = int(round(100.0 * used_kb / total_kb))
        return used_gb, total_gb, pct
    except Exception:
        return 0.0, 0.0, 0


def read_temp_c() -> int | None:
    temps = []
    for path in glob.glob("/sys/class/thermal/thermal_zone*/temp"):
        try:
            with open(path, "r", encoding="utf-8") as f:
                val = int(f.read().strip())
            if 1000 < val < 120000:
                temps.append(val // 1000)
        except Exception:
            pass
    for path in glob.glob("/sys/class/hwmon/hwmon*/temp*_input"):
        try:
            with open(path, "r", encoding="utf-8") as f:
                val = int(f.read().strip())
            if 1000 < val < 120000:
                temps.append(val // 1000)
        except Exception:
            pass
    return max(temps) if temps else None


def read_volume() -> tuple[int, bool]:
    try:
        out = subprocess.check_output(
            ["wpctl", "get-volume", "@DEFAULT_AUDIO_SINK@"],
            text=True,
            stderr=subprocess.DEVNULL,
            timeout=1.5,
        ).strip()
        muted = "[MUTED]" in out
        m = re.search(r"([0-9]+\.[0-9]+)", out)
        pct = int(round(float(m.group(1)) * 100)) if m else 0
        return pct, muted
    except Exception:
        return 0, False


def stop_active_app() -> None:
    global _active_proc, _active_app_id
    with _proc_lock:
        proc = _active_proc
        _active_proc = None
        _active_app_id = None
    if proc and proc.poll() is None:
        try:
            os.killpg(os.getpgid(proc.pid), signal.SIGTERM)
            proc.wait(timeout=2.0)
        except Exception:
            try:
                os.killpg(os.getpgid(proc.pid), signal.SIGKILL)
            except Exception:
                pass
    # Ensure sandboxed Flatpak/Electron/Firefox/mpv children exit completely (zero bg bandwidth)
    subprocess.run(["pkill", "-x", "mpv"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False)
    subprocess.run(["flatpak", "kill", "org.jellyfin.JellyfinDesktop"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False)


def refocus_launcher() -> None:
    try:
        out = subprocess.check_output(["wmctrl", "-lx"], text=True, stderr=subprocess.DEVNULL)
        for line in out.splitlines():
            low = line.lower()
            if "home tv" in low or "127.0.0.1" in low or "tv-launcher" in low:
                wid = line.split()[0]
                subprocess.run(["wmctrl", "-i", "-a", wid], stderr=subprocess.DEVNULL)
                subprocess.run(["xdotool", "windowactivate", wid], stderr=subprocess.DEVNULL)
                break
    except Exception:
        pass


def _watch_child(proc: subprocess.Popen) -> None:
    global _active_proc, _active_app_id
    proc.wait()
    with _proc_lock:
        if _active_proc is proc:
            _active_proc = None
            _active_app_id = None
    refocus_launcher()


def launch_command(app_id: str, cmd: list[str], extra_env: dict | None = None) -> None:
    global _active_proc, _active_app_id
    stop_active_app()
    env = os.environ.copy()
    uid = os.getuid()
    env.setdefault("XDG_RUNTIME_DIR", f"/run/user/{uid}")
    env.setdefault("DBUS_SESSION_BUS_ADDRESS", f"unix:path=/run/user/{uid}/bus")
    if extra_env:
        env.update(extra_env)
    proc = subprocess.Popen(
        cmd,
        env=env,
        start_new_session=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    with _proc_lock:
        _active_proc = proc
        _active_app_id = app_id
    threading.Thread(target=_watch_child, args=(proc,), daemon=True).start()


def build_launch_cmd(app_id: str, target: str | None) -> list[str]:
    cfg = load_config()
    chromium = find_chromium()
    PROFILES_DIR.mkdir(parents=True, exist_ok=True)

    if app_id == "jellyfin":
        if shutil.which("jellyfinmediaplayer"):
            return ["jellyfinmediaplayer", "--tv", "--fullscreen"]
        for jf_id in ("org.jellyfin.JellyfinDesktop", "org.jellyfin.JellyfinMediaPlayer"):
            if has_flatpak_app(jf_id):
                return ["flatpak", "run", jf_id, "--tv", "--fullscreen"]
        jf_url = cfg.get("jellyfin_url", "http://localhost:8096")
        return [
            chromium,
            f"--user-data-dir={PROFILES_DIR / 'chromium-jellyfin'}",
            "--kiosk",
            "--no-first-run",
            "--disable-infobars",
            "--disable-extensions",
            "--autoplay-policy=no-user-gesture-required",
            f"--app={jf_url}",
        ]

    if app_id == "youtube":
        for vt_bin in (shutil.which("vacuumtube"), shutil.which("VacuumTube"), "/opt/VacuumTube/vacuumtube"):
            if vt_bin and os.path.isfile(vt_bin) and os.access(vt_bin, os.X_OK):
                return [vt_bin]
        if has_flatpak_app("rocks.shy.VacuumTube"):
            return ["flatpak", "run", "rocks.shy.VacuumTube"]
        return [
            chromium,
            f"--user-data-dir={PROFILES_DIR / 'chromium-yt-tv'}",
            "--kiosk",
            "--no-first-run",
            "--disable-infobars",
            "--user-agent=Mozilla/5.0 (SMART-TV; LINUX; Tizen 6.0) AppleWebKit/537.36 (KHTML, like Gecko) 85.0.4183.93/6.0 TV Safari/537.36",
            "--app=https://www.youtube.com/tv",
        ]

    if app_id == "ytmusic":
        ytm_bin = shutil.which("youtube-music") or "/opt/YouTube Music/youtube-music"
        if os.path.isfile(ytm_bin) and os.access(ytm_bin, os.X_OK):
            return [ytm_bin, "--force-device-scale-factor=2"]
        cmd = [
            chromium,
            f"--user-data-dir={PROFILES_DIR / 'chromium-ytm'}",
            "--kiosk",
            "--no-first-run",
            "--disable-infobars",
            "--force-device-scale-factor=2",
            "--app=https://music.youtube.com",
        ]
        if YTM_EXT_DIR.is_dir():
            cmd.append(f"--load-extension={YTM_EXT_DIR}")
        return cmd

    if app_id == "firefox":
        return [shutil.which("firefox") or "firefox"]

    if app_id == "terminal":
        if shutil.which("xfce4-terminal"):
            return ["xfce4-terminal", "--fullscreen", "--hide-menubar", "--hide-scrollbar", "--disable-server"]
        term = shutil.which("gnome-terminal") or shutil.which("x-terminal-emulator") or "gnome-terminal"
        return [term, "--full-screen", "--wait"]

    if app_id == "mpv":
        if not target:
            raise ValueError("Missing media target path or URL")
        cmd = [
            "mpv",
            "--fs",
            "--hwdec=auto-safe",
            "--osd-font-size=44",
            "--keep-open=no",
        ]
        if target.startswith("http://") or target.startswith("https://"):
            cmd.extend([
                "--force-window=immediate",
                "--osd-level=1",
                "--osd-playing-msg=Loading stream…",
                "--ytdl=no",
                "--cache=yes",
                "--cache-secs=4",
                "--demuxer-max-bytes=16MiB",
                "--demuxer-max-back-bytes=4MiB",
                "--demuxer-lavf-probesize=500000",
                "--demuxer-lavf-analyzeduration=1",
                "--network-timeout=8",
            ])
        if MPV_INPUT_CONF.is_file():
            cmd.append(f"--input-conf={MPV_INPUT_CONF}")
        cmd.append(target)
        return cmd

    if app_id == "url":
        if not target or not (target.startswith("http://") or target.startswith("https://")):
            raise ValueError("Invalid URL")
        return [
            chromium,
            f"--user-data-dir={PROFILES_DIR / 'chromium-shortcut'}",
            "--kiosk",
            "--no-first-run",
            "--disable-infobars",
            f"--app={target}",
        ]

    raise ValueError(f"Unknown app id: {app_id}")


def list_media_files(req_path: str | None) -> dict:
    cfg = load_config()
    roots = [
        os.path.expanduser(r)
        for r in cfg.get("media_dirs", [])
        if os.path.isdir(os.path.expanduser(r))
    ]
    for mount_base in ("/mnt", "/media"):
        if os.path.isdir(mount_base):
            try:
                for entry in sorted(os.scandir(mount_base), key=lambda e: e.name.lower()):
                    if entry.is_dir() and entry.path not in roots:
                        roots.append(entry.path)
            except PermissionError:
                pass
    if not roots:
        roots = [str(Path.home())]

    if not req_path:
        entries = [
            {
                "name": os.path.basename(r) or r,
                "path": r,
                "is_dir": True,
                "type": "dir",
            }
            for r in roots
        ]
        return {
            "path": "",
            "parent": None,
            "roots": roots,
            "entries": entries,
        }

    current = os.path.realpath(req_path)
    if not os.path.isdir(current):
        return {"path": "", "parent": None, "roots": roots, "entries": []}

    parent = os.path.dirname(current) if current != "/" else None
    entries = []
    try:
        with os.scandir(current) as it:
            for entry in it:
                if entry.name.startswith("."):
                    continue
                try:
                    is_dir = entry.is_dir()
                except OSError:
                    continue
                if is_dir:
                    entries.append({
                        "name": entry.name,
                        "path": entry.path,
                        "is_dir": True,
                        "type": "dir",
                    })
                else:
                    ext = os.path.splitext(entry.name)[1].lower()
                    if ext in MEDIA_EXTS:
                        entries.append({
                            "name": entry.name,
                            "path": entry.path,
                            "is_dir": False,
                            "type": "video" if ext in VIDEO_EXTS else "audio",
                        })
    except PermissionError:
        pass

    entries.sort(key=lambda e: (not e["is_dir"], e["name"].lower()))
    return {
        "path": current,
        "parent": parent,
        "roots": roots,
        "entries": entries[:200],
    }


_iptv_mem_cache = {"key": None, "channels": []}


def _fetch_m3u_lines(pl: str) -> list[str]:
    if pl.startswith("http://") or pl.startswith("https://"):
        PROFILES_DIR.mkdir(parents=True, exist_ok=True)
        digest = hashlib.sha256(pl.encode("utf-8")).hexdigest()[:12]
        cache_file = PROFILES_DIR / f"iptv-{digest}.m3u"
        stale = (not cache_file.is_file()) or (time.time() - cache_file.stat().st_mtime > 43200)
        if stale:
            req = urllib.request.Request(pl, headers={"User-Agent": "HOME-TV-Launcher/1.0"})
            with urllib.request.urlopen(req, timeout=15) as resp:
                raw = resp.read()
            cache_file.write_bytes(raw)
        with open(cache_file, "r", encoding="utf-8", errors="ignore") as f:
            return [ln.strip() for ln in f if ln.strip()]

    pl_path = os.path.expanduser(pl)
    if not os.path.isfile(pl_path):
        return []
    with open(pl_path, "r", encoding="utf-8", errors="ignore") as f:
        return [ln.strip() for ln in f if ln.strip()]


def parse_m3u_playlists(req_group: str | None = None, req_query: str | None = None) -> dict:
    cfg = load_config()
    playlists = [p for p in cfg.get("iptv_playlists", []) if isinstance(p, str)]
    cache_key = tuple(playlists)
    if _iptv_mem_cache["key"] == cache_key and _iptv_mem_cache["channels"]:
        channels = _iptv_mem_cache["channels"]
    else:
        channels = []
        for pl in playlists:
            try:
                lines = _fetch_m3u_lines(pl)
                meta_name = None
                meta_group = "General"
                for ln in lines:
                    if ln.startswith("#EXTINF"):
                        m_grp = re.search(r'group-title="([^"]*)"', ln)
                        raw_grp = m_grp.group(1).strip() if m_grp and m_grp.group(1) else "General"
                        meta_group = raw_grp.split(";")[0].strip() or "General"
                        meta_name = ln.split(",", 1)[1].strip() if "," in ln else "Channel"
                    elif not ln.startswith("#") and meta_name:
                        channels.append({
                            "name": meta_name,
                            "group": meta_group,
                            "url": ln,
                        })
                        meta_name = None
            except Exception:
                continue
        _iptv_mem_cache["key"] = cache_key
        _iptv_mem_cache["channels"] = channels

    if req_query:
        q = req_query.strip().lower()
        pool = [c for c in channels if c["group"] == req_group] if req_group else channels
        matched = [c for c in pool if q in c["name"].lower() or q in c["group"].lower()]
        return {
            "mode": "channels",
            "group": req_group,
            "query": req_query,
            "channels": matched[:200],
            "total": len(matched),
            "playlists": playlists,
        }

    if req_group:
        matched = [c for c in channels if c["group"] == req_group]
        return {
            "mode": "channels",
            "group": req_group,
            "channels": matched[:400],
            "total": len(matched),
            "playlists": playlists,
        }

    if len(channels) > 100:
        counts: dict[str, int] = {}
        for c in channels:
            g = c["group"]
            counts[g] = counts.get(g, 0) + 1
        groups = [
            {"name": g, "count": cnt}
            for g, cnt in sorted(counts.items(), key=lambda kv: (-kv[1], kv[0].lower()))
        ]
        return {
            "mode": "groups",
            "groups": groups,
            "channels": [],
            "total": len(channels),
            "playlists": playlists,
        }

    return {"mode": "channels", "group": None, "channels": channels, "total": len(channels), "playlists": playlists}


def run_action(action: str) -> dict:
    if action == "go_home":
        stop_active_app()
        refocus_launcher()
        return {"ok": True, "message": "Returned to TV Home"}

    if action == "volume_up":
        subprocess.run(["wpctl", "set-volume", "-l", "1.5", "@DEFAULT_AUDIO_SINK@", "5%+"], check=False)
        pct, muted = read_volume()
        return {"ok": True, "volume_percent": pct, "muted": muted}

    if action == "volume_down":
        subprocess.run(["wpctl", "set-volume", "@DEFAULT_AUDIO_SINK@", "5%-"], check=False)
        pct, muted = read_volume()
        return {"ok": True, "volume_percent": pct, "muted": muted}

    if action == "mute":
        subprocess.run(["wpctl", "set-mute", "@DEFAULT_AUDIO_SINK@", "toggle"], check=False)
        pct, muted = read_volume()
        return {"ok": True, "volume_percent": pct, "muted": muted}

    if action == "restart_jellyfin":
        subprocess.run(["sudo", "-n", "systemctl", "restart", "jellyfin.service"], check=False)
        return {"ok": True, "message": "Jellyfin restarted"}

    if action == "sleep":
        subprocess.run(["xset", "dpms", "force", "off"], check=False)
        return {"ok": True, "message": "Display sleeping"}

    if action == "switch_desktop":
        stop_active_app()
        subprocess.Popen(
            ["sudo", "-n", "/usr/local/bin/tv-session-switch", "desktop"],
            start_new_session=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        return {"ok": True, "message": "Switching to GNOME Desktop..."}

    if action == "reboot":
        stop_active_app()
        subprocess.Popen(
            ["sudo", "-n", "systemctl", "reboot"],
            start_new_session=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        return {"ok": True, "message": "Rebooting server..."}

    raise ValueError(f"Unsupported action: {action}")


class TVLauncherHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(STATIC_DIR), **kwargs)

    def log_message(self, format, *args):
        # Keep stdout quiet in production TV mode
        pass

    def _send_json(self, data: dict, status: int = HTTPStatus.OK) -> None:
        raw = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def _read_json_body(self) -> dict:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0 or length > 65536:
            return {}
        return json.loads(self.rfile.read(length).decode("utf-8"))

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/config":
            return self._send_json(load_config())

        if parsed.path == "/api/stats":
            used_gb, total_gb, ram_pct = read_ram_stats()
            vol_pct, muted = read_volume()
            with _proc_lock:
                active = _active_app_id
            return self._send_json({
                "cpu_percent": read_cpu_percent(),
                "ram_used_gb": used_gb,
                "ram_total_gb": total_gb,
                "ram_percent": ram_pct,
                "temp_c": read_temp_c(),
                "volume_percent": vol_pct,
                "muted": muted,
                "active_app": active,
            })

        if parsed.path == "/api/files":
            qs = urllib.parse.parse_qs(parsed.query)
            req_path = qs.get("path", [None])[0]
            return self._send_json(list_media_files(req_path))

        if parsed.path == "/api/iptv":
            qs = urllib.parse.parse_qs(parsed.query)
            req_group = qs.get("group", [None])[0]
            req_query = qs.get("q", [None])[0]
            return self._send_json(parse_m3u_playlists(req_group, req_query))

        return super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        try:
            body = self._read_json_body()
        except Exception:
            return self._send_json({"ok": False, "error": "Invalid JSON"}, HTTPStatus.BAD_REQUEST)

        if parsed.path == "/api/launch":
            app_id = body.get("id", "")
            target = body.get("target")
            try:
                cmd = build_launch_cmd(app_id, target)
                extra_env = {"GDK_SCALE": "2", "GDK_DPI_SCALE": "1"} if app_id in ("firefox", "terminal") else None
                launch_command(app_id, cmd, extra_env=extra_env)
                return self._send_json({"ok": True, "launched": app_id})
            except Exception as e:
                return self._send_json({"ok": False, "error": str(e)}, HTTPStatus.BAD_REQUEST)

        if parsed.path == "/api/action":
            action = body.get("action", "")
            try:
                res = run_action(action)
                return self._send_json(res)
            except Exception as e:
                return self._send_json({"ok": False, "error": str(e)}, HTTPStatus.BAD_REQUEST)

        return self._send_json({"ok": False, "error": "Not found"}, HTTPStatus.NOT_FOUND)


def main():
    read_cpu_percent()  # prime baseline
    server = ThreadingHTTPServer((HOST, PORT), TVLauncherHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        stop_active_app()
        server.server_close()


if __name__ == "__main__":
    main()
