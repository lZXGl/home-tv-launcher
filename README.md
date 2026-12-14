# HOME TV — Lightweight Linux "Android TV" Launcher

![HOME TV Demo](assets/demo.gif)

Turn any Linux home server connected to a TV into a fast, low-resource, **100% D-pad navigable living-room media hub** — controlled from bed with a cheap wireless mini-remote, with **zero GNOME overhead** underneath and a **one-button toggle to Headless Terminal Mode (0% GPU/CPU)**.

---

## Highlights

- **Zero-GNOME TV Session:** Runs inside a bare Openbox X11 session (~45 MB base) instead of layering on top of GNOME. Click **Switch to Desktop** in the `☰` menu to swap cleanly to GNOME without ever running both GUIs at once.
- **One-Button Headless Toggle (`KEY_MAIL`):** Press your remote's Email button to drop cleanly to `multi-user.target` (**0% GPU/CPU, 0 MB GUI**) in `<1s`; press again to boot straight back into **TV Mode + delayed intro animation**.
- **Cinematic Dark 10-Foot UI:** Pure HTML/CSS/JS (zero Node build step, zero `backdrop-filter` blur tax) with 60 FPS GPU spring focus rings, dynamic per-app ambient glow, 12-hour clock, and synthesized Web Audio tactile UI sounds.
- **Native TV-Mode Media Stack:**
  - **Jellyfin:** Native `jellyfinmediaplayer --tv --fullscreen` (`~1.1s` launch, hardware `libmpv` direct-play).
  - **YouTube TV:** Native [VacuumTube](https://github.com/shy1132/VacuumTube) Leanback UI (AdBlock + SponsorBlock + DeArrow) with automatic Chromium TV fallback.
  - **YouTube Music:** Installed desktop app at **200% scale** (`--force-device-scale-factor=2`).
  - **Local Files & IPTV:** Built-in 10-foot drive/folder & `.m3u` playlist browser playing in fullscreen `mpv` with remote keymaps.
  - **Browser & Terminal:** Firefox and `xfce4-terminal` launched fullscreen at **200% scale** (`GDK_SCALE=2`).
- **Floating Vertical Volume OSD:** Lightweight GTK3 popup floats right-middle above any fullscreen app without stealing keyboard focus.

---

## Architecture

```mermaid
flowchart LR
    REMOTE["USB Mini-Remote (KEY_MAIL)"] -->|Toggle| TOGGLE["tv-remote-toggle.py (<8 MB)"]
    TOGGLE -->|OFF| CLI["Headless Terminal Mode (0% GUI)"]
    TOGGLE -->|ON| GDM["GDM3 Autologin (tv-mode)"]
    GDM --> OB["Minimal Openbox X11 (~45 MB)"]
    OB --> UI["HOME TV Launcher (Chromium Kiosk + Python stdlib API)"]
    OB --> OSD["Vertical Volume OSD (GTK3)"]
    UI --> APPS["Jellyfin TV / VacuumTube / YT Music / mpv / Firefox / Terminal"]
    APPS -->|Home / F12 / Alt+F4| UI
```

---

## Remote Controls

| Key | Action |
|---|---|
| `Arrow Keys` | 2D D-pad navigation across Media, Library, and `☰` Menu Drawer |
| `Enter` | Launch app / open folder / play media |
| `Esc` / `Backspace` / `BrowserBack` | Step back / close overlays / quit `mpv` |
| `Home` / `XF86HomePage` / `F12` / `Alt+F4` | Close active app cleanly and snap back to **HOME TV** |
| `Volume +` / `Volume −` / `Mute` | Adjust PipeWire audio + show vertical floating Volume OSD |
| `Email (KEY_MAIL)` | Toggle between **TV Mode** and **Headless Terminal Mode** |

---

## Quick Install (Ubuntu 24.04 / Debian with GDM3 + X11)

```bash
git clone https://github.com/lZXGl/home-tv-launcher.git ~/tv-launcher
chmod +x ~/tv-launcher/system/install.sh
~/tv-launcher/system/install.sh
```

Switch to TV Mode immediately:

```bash
sudo /usr/local/bin/tv-session-switch tv
```

Edit `~/tv-launcher/config.json` to customize apps, web shortcuts, local media directories, or `.m3u` IPTV playlist paths.

---

## License

MIT — see [LICENSE](LICENSE).
