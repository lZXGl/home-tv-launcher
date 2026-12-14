#!/usr/bin/env python3
"""
Large 10-foot Vertical Right-Middle Volume OSD (GTK3 override-redirect popup).
Uses crisp GTK symbolic vector speaker icons and a bold vertical bar readable from bed.
"""

import os
import re
import signal
import subprocess
import gi

gi.require_version("Gtk", "3.0")
gi.require_version("Gdk", "3.0")
from gi.repository import Gdk, GLib, Gtk

CSS = b"""
window {
    background-color: transparent;
}
.osd-box {
    background-color: rgba(15, 18, 28, 0.94);
    border: 2px solid rgba(255, 255, 255, 0.24);
    border-radius: 26px;
    padding: 22px 20px;
}
.osd-pct {
    font-family: Inter, Ubuntu, sans-serif;
    font-size: 22px;
    font-weight: 700;
    color: #f5f7fa;
    min-width: 56px;
}
.osd-icon {
    color: #ffffff;
}
progressbar trough {
    min-width: 14px;
    border-radius: 999px;
    background-color: rgba(255, 255, 255, 0.16);
    border: none;
}
progressbar progress {
    min-width: 14px;
    border-radius: 999px;
    background-color: #ffffff;
    border: none;
}
.muted progressbar progress {
    background-color: #f87171;
}
.muted .osd-pct,
.muted .osd-icon {
    color: #f87171;
}
"""


def get_volume() -> tuple[int, bool]:
    try:
        out = subprocess.check_output(
            ["wpctl", "get-volume", "@DEFAULT_AUDIO_SINK@"],
            text=True,
            stderr=subprocess.DEVNULL,
            timeout=1.0,
        ).strip()
        muted = "[MUTED]" in out
        m = re.search(r"([0-9]+\.[0-9]+)", out)
        pct = int(round(float(m.group(1)) * 100)) if m else 0
        return pct, muted
    except Exception:
        return 0, False


class VolumeOSD(Gtk.Window):
    def __init__(self):
        super().__init__(type=Gtk.WindowType.POPUP)
        self.set_decorated(False)
        self.set_keep_above(True)
        self.set_accept_focus(False)
        self.set_skip_taskbar_hint(True)
        self.set_skip_pager_hint(True)
        self.set_app_paintable(True)

        screen = self.get_screen()
        visual = screen.get_rgba_visual()
        if visual:
            self.set_visual(visual)
        provider = Gtk.CssProvider()
        provider.load_from_data(CSS)
        Gtk.StyleContext.add_provider_for_screen(
            screen, provider, Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION
        )

        self.box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=16)
        self.box.get_style_context().add_class("osd-box")

        self.pct_label = Gtk.Label(label="0%")
        self.pct_label.get_style_context().add_class("osd-pct")

        self.bar = Gtk.ProgressBar()
        self.bar.set_orientation(Gtk.Orientation.VERTICAL)
        self.bar.set_inverted(True)
        self.bar.set_size_request(14, 240)
        self.bar.set_halign(Gtk.Align.CENTER)

        self.icon_img = Gtk.Image.new_from_icon_name("audio-volume-high-symbolic", Gtk.IconSize.DIALOG)
        self.icon_img.set_pixel_size(34)
        self.icon_img.get_style_context().add_class("osd-icon")

        self.box.pack_start(self.pct_label, False, False, 0)
        self.box.pack_start(self.bar, True, True, 0)
        self.box.pack_start(self.icon_img, False, False, 0)
        self.add(self.box)
        self.box.show_all()

        self.hide_source_id = None
        self._position_window()

    def _position_window(self):
        display = Gdk.Display.get_default()
        mon = display.get_primary_monitor() or display.get_monitor(0)
        geo = mon.get_geometry()
        _, nat = self.get_preferred_size()
        w = max(nat.width, 96)
        h = max(nat.height, 340)
        x = geo.x + geo.width - w - 42
        y = geo.y + (geo.height - h) // 2
        self.move(x, y)

    def show_current_volume(self):
        pct, muted = get_volume()
        ctx = self.box.get_style_context()
        if muted or pct == 0:
            self.icon_img.set_from_icon_name("audio-volume-muted-symbolic", Gtk.IconSize.DIALOG)
            self.pct_label.set_text("MUTE" if muted else "0%")
            ctx.add_class("muted")
        else:
            if pct < 35:
                icon = "audio-volume-low-symbolic"
            elif pct < 70:
                icon = "audio-volume-medium-symbolic"
            else:
                icon = "audio-volume-high-symbolic"
            self.icon_img.set_from_icon_name(icon, Gtk.IconSize.DIALOG)
            self.pct_label.set_text(f"{pct}%")
            ctx.remove_class("muted")

        self.icon_img.set_pixel_size(34)
        self.bar.set_fraction(max(0.0, min(1.0, pct / 100.0)))
        self._position_window()
        self.show()

        if self.hide_source_id is not None:
            GLib.source_remove(self.hide_source_id)
        self.hide_source_id = GLib.timeout_add(1500, self._hide_osd)
        return True

    def _hide_osd(self):
        self.hide()
        self.hide_source_id = None
        return False


def main():
    with open("/tmp/tv-volume-osd.pid", "w", encoding="utf-8") as f:
        f.write(str(os.getpid()))
    osd = VolumeOSD()
    GLib.unix_signal_add(GLib.PRIORITY_HIGH, signal.SIGUSR1, osd.show_current_volume)
    GLib.unix_signal_add(GLib.PRIORITY_DEFAULT, signal.SIGTERM, Gtk.main_quit)
    GLib.unix_signal_add(GLib.PRIORITY_DEFAULT, signal.SIGINT, Gtk.main_quit)
    Gtk.main()


if __name__ == "__main__":
    main()
