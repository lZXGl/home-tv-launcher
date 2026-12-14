#!/usr/bin/env python3
"""
Lightweight evdev listener for a USB mini-remote's Email button (KEY_MAIL = 155).
Toggles cleanly between TV Mode (graphical.target) and Headless Terminal Mode (multi-user.target).
Zero external dependencies (Python stdlib only, <8 MB RAM, 0% idle CPU).
"""

import glob
import logging
import os
import select
import struct
import subprocess
import time

logging.basicConfig(level=logging.INFO, format="[%(asctime)s] %(message)s")

EVENT_FORMAT = "qqHHi"
EVENT_SIZE = struct.calcsize(EVENT_FORMAT)
EV_KEY = 1
KEY_MAIL = int(os.environ.get("TV_TOGGLE_KEYCODE", "155"))
SLEEP_FLAG = "/run/tv-manual-sleep"
DEBOUNCE_SEC = 2.0


def open_remote_devices():
    fds = {}
    patterns = [
        "/dev/input/by-id/*event-kbd",
        "/dev/input/by-id/*event-if01",
    ]
    for pat in patterns:
        for path in sorted(glob.glob(pat)):
            try:
                fd = os.open(path, os.O_RDONLY | os.O_NONBLOCK)
                fds[fd] = path
                logging.info("Watching remote device: %s", path)
            except OSError as e:
                logging.warning("Could not open %s: %s", path, e)
    return fds


def is_gui_active() -> bool:
    r1 = subprocess.run(["systemctl", "is-active", "--quiet", "graphical.target"])
    if r1.returncode == 0:
        return True
    r2 = subprocess.run(["systemctl", "is-active", "--quiet", "gdm.service"])
    return r2.returncode == 0


def toggle_tv_mode():
    if is_gui_active():
        logging.info("Toggle key pressed -> Switching to Headless Terminal Mode...")
        with open(SLEEP_FLAG, "w", encoding="utf-8") as f:
            f.write("1\n")
        subprocess.run(["/usr/local/bin/tv-session-switch", "tv", "--no-restart"], check=False)
        subprocess.run(["systemctl", "isolate", "multi-user.target"], check=False)
        subprocess.run(["pkill", "-f", "tv-launcher/server.py"], check=False)
        subprocess.run(["pkill", "-f", "tv-launcher/scripts/volume-osd.py"], check=False)
        logging.info("Now in Headless Terminal Mode (0% GUI).")
    else:
        logging.info("Toggle key pressed -> Booting TV Mode...")
        try:
            os.remove(SLEEP_FLAG)
        except FileNotFoundError:
            pass
        subprocess.run(["/usr/local/bin/tv-session-switch", "tv", "--no-restart"], check=False)
        subprocess.run(["systemctl", "start", "graphical.target"], check=False)
        logging.info("TV Mode started.")


def main():
    last_toggle = 0.0
    while True:
        fds = open_remote_devices()
        if not fds:
            time.sleep(3)
            continue
        try:
            while fds:
                r, _, _ = select.select(list(fds.keys()), [], [], 5.0)
                for fd in r:
                    try:
                        data = os.read(fd, EVENT_SIZE * 16)
                    except OSError:
                        os.close(fd)
                        fds.pop(fd, None)
                        continue
                    for i in range(0, len(data) - EVENT_SIZE + 1, EVENT_SIZE):
                        _, _, ev_type, code, value = struct.unpack(EVENT_FORMAT, data[i : i + EVENT_SIZE])
                        if ev_type == EV_KEY and value == 1:
                            if code == KEY_MAIL:
                                now = time.time()
                                if now - last_toggle >= DEBOUNCE_SEC:
                                    last_toggle = now
                                    toggle_tv_mode()
        finally:
            for fd in list(fds.keys()):
                try:
                    os.close(fd)
                except OSError:
                    pass
        time.sleep(2)


if __name__ == "__main__":
    main()
