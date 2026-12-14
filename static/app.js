(() => {
  'use strict';

  const FALLBACK_CONFIG = {
    title: 'HOME TV',
    apps: [
      { id: 'jellyfin', name: 'Jellyfin', subtitle: 'Movies, Shows & Music (TV Mode)', accent: '#7c5cff', icon: 'jellyfin' },
      { id: 'youtube', name: 'YouTube TV', subtitle: 'Ad-Free Leanback Interface', accent: '#ff2e4c', icon: 'youtube' },
      { id: 'ytmusic', name: 'YouTube Music', subtitle: 'D-Pad Music Kiosk', accent: '#ff6b35', icon: 'music' }
    ],
    shortcuts: []
  };

  const ICONS = {
    jellyfin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3L3 19h18L12 3z"/><path d="M12 9.5l-4 7h8l-4-7z" fill="currentColor" opacity="0.35"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5" width="19" height="14" rx="4"/><polygon points="10,9.5 16,12 10,14.5" fill="currentColor" stroke="none"/></svg>',
    music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><polygon points="11,10.5 14.5,12 11,13.5" fill="currentColor" stroke="none"/></svg>',
    files: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/></svg>',
    film: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 4v16M17 4v16M3 8h4M3 12h18M3 16h4M17 8h4M17 16h4"/></svg>',
    iptv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M8 21h8M12 18v3M8 3l4 3 4-3"/></svg>',
    firefox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3.5 12h17M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
    terminal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>',
    shortcut: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3.5 12h17M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
    desktop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>',
    volDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 12h4"/></svg>',
    volUp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 12h5M18 9.5v5"/></svg>',
    mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M22 9l-6 6M16 9l6 6"/></svg>',
    restart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    keys: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6.5 10h2M11 10h2M15.5 10h2M7.5 14h9"/></svg>',
    sleep: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
    reboot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v8"/><path d="M18.4 6.6a9 9 0 1 1-12.8 0"/></svg>'
  };

  const state = {
    rows: [[], [], []],
    rowIndex: 1,
    colIndex: 0,
    mode: 'home', // 'home' | 'menu' | 'files' | 'iptv' | 'keys' | 'confirm'
    menu: { items: [], index: 0 },
    files: { path: '', parent: null, history: [], entries: [], index: 0 },
    iptv: { channels: [], index: 0 },
    confirm: { index: 0, onConfirm: null },
    keyTesterEscCount: 0,
    focusedEl: null,
    toastTimer: null
  };

  const dom = {
    btnMenu: document.getElementById('btn-menu'),
    brandTitle: document.getElementById('brand-title'),
    clockTime: document.getElementById('clock-time'),
    clockDate: document.getElementById('clock-date'),
    rowMedia: document.getElementById('row-media'),
    rowLibrary: document.getElementById('row-library'),
    overlayMenu: document.getElementById('overlay-menu'),
    menuList: document.getElementById('menu-list'),
    overlayFiles: document.getElementById('overlay-files'),
    filesBreadcrumbs: document.getElementById('files-breadcrumbs'),
    filesList: document.getElementById('files-list'),
    overlayIptv: document.getElementById('overlay-iptv'),
    iptvSearch: document.getElementById('iptv-search'),
    iptvList: document.getElementById('iptv-list'),
    overlayKeys: document.getElementById('overlay-keys'),
    keytesterEscHint: document.getElementById('keytester-esc-hint'),
    ktKey: document.getElementById('kt-key'),
    ktCode: document.getElementById('kt-code'),
    ktKeycode: document.getElementById('kt-keycode'),
    overlayConfirm: document.getElementById('overlay-confirm'),
    confirmTitle: document.getElementById('confirm-title'),
    confirmMessage: document.getElementById('confirm-message'),
    btnConfirmCancel: document.getElementById('btn-confirm-cancel'),
    btnConfirmOk: document.getElementById('btn-confirm-ok'),
    toast: document.getElementById('launch-toast'),
    toastText: document.getElementById('toast-text')
  };

  function el(tag, className, html) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (html !== undefined) node.innerHTML = html;
    return node;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function apiGet(url) {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  async function apiPost(url, payload) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json().catch(() => ({ ok: true }));
  }

  function showToast(message, durationMs = 2400) {
    clearTimeout(state.toastTimer);
    dom.toastText.textContent = message;
    dom.toast.classList.remove('hidden');
    state.toastTimer = setTimeout(() => dom.toast.classList.add('hidden'), durationMs);
  }

  const SFX = (() => {
    let ctx = null;
    function getCtx() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    function tone(freqStart, freqEnd, duration, gainPeak, type = 'sine', delay = 0) {
      try {
        const c = getCtx();
        if (!c) return;
        const t0 = c.currentTime + delay;
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freqStart, t0);
        if (freqEnd !== freqStart) {
          osc.frequency.exponentialRampToValueAtTime(freqEnd, t0 + duration);
        }
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(t0);
        osc.stop(t0 + duration + 0.01);
      } catch {
        // Ignore audio errors silently
      }
    }
    return {
      move: () => tone(310, 185, 0.032, 0.055, 'triangle'),
      select: () => {
        tone(520, 660, 0.065, 0.07, 'sine', 0);
        tone(780, 780, 0.085, 0.05, 'sine', 0.045);
      },
      back: () => tone(320, 190, 0.075, 0.055, 'sine'),
      boot: () => {
        tone(261.6, 261.6, 0.42, 0.04, 'sine', 0);
        tone(392.0, 392.0, 0.5, 0.035, 'sine', 0.09);
      }
    };
  })();

  function pulsePress(node) {
    SFX.select();
    if (!node) return;
    node.classList.remove('pressed');
    void node.offsetWidth;
    node.classList.add('pressed');
    setTimeout(() => node.classList.remove('pressed'), 120);
  }

  function updateClock() {
    const now = new Date();
    dom.clockTime.textContent = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
    dom.clockDate.textContent = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  }

  function focusHomeTile(r, c) {
    const rowCount = state.rows.length;
    state.rowIndex = Math.max(0, Math.min(r, rowCount - 1));
    const row = state.rows[state.rowIndex];
    if (!row || !row.length) return;
    state.colIndex = Math.max(0, Math.min(c, row.length - 1));

    const prevEl = state.focusedEl;
    if (prevEl) prevEl.classList.remove('is-focused');
    const active = row[state.colIndex];
    active.el.classList.add('is-focused');
    state.focusedEl = active.el;
    if (prevEl && prevEl !== active.el) SFX.move();
    document.documentElement.style.setProperty('--spot-color', active.el.dataset.accent || '#7c5cff');
    active.el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'auto' });
  }

  async function launchTarget(label, payload) {
    showToast(`Launching ${label}…`, 2600);
    try {
      await apiPost('/api/launch', payload);
    } catch (err) {
      showToast(`Failed to launch ${label}: ${err.message}`, 3200);
    }
  }

  async function runServerAction(label, action) {
    try {
      const res = await apiPost('/api/action', { action });
      if (res && res.message) {
        showToast(res.message, 2200);
      } else if (!action.startsWith('volume_') && action !== 'mute') {
        showToast(`${label} requested`, 2000);
      }
    } catch (err) {
      showToast(`${label} failed: ${err.message}`, 3000);
    }
  }

  function openConfirm(title, message, onConfirm) {
    state.mode = 'confirm';
    state.confirm = { index: 0, onConfirm };
    dom.confirmTitle.textContent = title;
    dom.confirmMessage.textContent = message;
    dom.overlayConfirm.classList.remove('hidden');
    updateConfirmFocus();
  }

  function closeConfirm() {
    dom.overlayConfirm.classList.add('hidden');
    state.mode = 'home';
    state.confirm.onConfirm = null;
  }

  function updateConfirmFocus() {
    dom.btnConfirmCancel.classList.toggle('is-focused', state.confirm.index === 0);
    dom.btnConfirmOk.classList.toggle('is-focused', state.confirm.index === 1);
  }

  function openMenuOverlay() {
    state.mode = 'menu';
    state.menu.index = 0;
    dom.overlayMenu.classList.remove('hidden');
    updateMenuFocus();
  }

  function closeMenuOverlay() {
    dom.overlayMenu.classList.add('hidden');
    state.mode = 'home';
  }

  function updateMenuFocus() {
    state.menu.items.forEach((item, idx) => {
      const active = idx === state.menu.index;
      item.el.classList.toggle('is-focused', active);
      if (active) item.el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'auto' });
    });
  }

  function buildDashboard(config) {
    const cfg = config && Array.isArray(config.apps) ? config : FALLBACK_CONFIG;
    dom.brandTitle.textContent = cfg.title || 'HOME TV';
    document.title = cfg.title || 'HOME TV';

    dom.rowMedia.innerHTML = '';
    dom.rowLibrary.innerHTML = '';
    dom.menuList.innerHTML = '';

    // Row 0: Top-left Hamburger Menu Button
    const menuRow = [{ el: dom.btnMenu, activate: openMenuOverlay }];
    dom.btnMenu.onclick = () => {
      focusHomeTile(0, 0);
      pulsePress(dom.btnMenu);
      openMenuOverlay();
    };

    // Row 1: Media
    const mediaRow = (cfg.apps || []).map((app) => {
      const accent = app.accent || '#7c5cff';
      const iconSvg = ICONS[app.icon] || ICONS[app.id] || ICONS.jellyfin;
      const card = el(
        'button',
        'tile tile-media',
        `<div class="tile-icon">${iconSvg}</div>
         <div>
           <div class="tile-title">${escapeHtml(app.name)}</div>
           <div class="tile-subtitle">${escapeHtml(app.subtitle || '')}</div>
         </div>`
      );
      card.type = 'button';
      card.dataset.accent = accent;
      card.style.setProperty('--tile-accent', accent);
      const activate = app.id === 'iptv'
        ? () => openIptvOverlay()
        : () => launchTarget(app.name, { id: app.id });
      return { el: card, activate };
    });

    // Row 2: Library & Shortcuts
    const libraryItems = [
      {
        name: 'Local Files',
        subtitle: 'Browse folders, movies & music',
        accent: '#38bdf8',
        icon: ICONS.files,
        activate: () => openFilesOverlay('')
      },
      ...(cfg.shortcuts || []).map((sc) => ({
        name: sc.name,
        subtitle: sc.subtitle || sc.url || 'Shortcut',
        accent: sc.accent || '#60a5fa',
        icon: ICONS[sc.icon] || ICONS.shortcut,
        activate: () => launchTarget(sc.name, { id: sc.id || 'shortcut', target: sc.url })
      }))
    ];

    const libraryRow = libraryItems.map((item) => {
      const card = el(
        'button',
        'tile tile-library',
        `<div class="tile-library-top">
           <div class="tile-icon">${item.icon}</div>
           <div class="tile-title">${escapeHtml(item.name)}</div>
         </div>
         <div class="tile-subtitle">${escapeHtml(item.subtitle)}</div>`
      );
      card.type = 'button';
      card.dataset.accent = item.accent;
      card.style.setProperty('--tile-accent', item.accent);
      return { el: card, activate: item.activate };
    });

    // Server & Controls Drawer Items
    const controlDefs = [
      {
        label: 'Switch to Desktop',
        icon: ICONS.desktop,
        accent: '#64748b',
        activate: () => {
          closeMenuOverlay();
          openConfirm('Switch to Desktop?', 'Exit TV mode and return to the desktop session.', () => runServerAction('Switch to Desktop', 'switch_desktop'));
        }
      },
      { label: 'Restart Jellyfin', icon: ICONS.restart, accent: '#7c5cff', activate: () => runServerAction('Restart Jellyfin', 'restart_jellyfin') },
      {
        label: 'Test Remote Keys',
        icon: ICONS.keys,
        accent: '#a855f7',
        activate: () => {
          closeMenuOverlay();
          openKeyTester();
        }
      },
      { label: 'Sleep Display', icon: ICONS.sleep, accent: '#6366f1', activate: () => runServerAction('Sleep Display', 'sleep') },
      {
        label: 'Reboot Server',
        icon: ICONS.reboot,
        accent: '#ef4444',
        danger: true,
        activate: () => {
          closeMenuOverlay();
          openConfirm('Reboot Server?', 'All active streams and sessions will be interrupted.', () => runServerAction('Reboot Server', 'reboot'));
        }
      }
    ];

    state.menu.items = controlDefs.map((ctrl, idx) => {
      const btn = el(
        'button',
        `menu-item${ctrl.danger ? ' is-danger' : ''}`,
        `${ctrl.icon}<span>${escapeHtml(ctrl.label)}</span>`
      );
      btn.type = 'button';
      btn.style.setProperty('--tile-accent', ctrl.accent);
      btn.addEventListener('click', () => {
        state.menu.index = idx;
        updateMenuFocus();
        pulsePress(btn);
        ctrl.activate();
      });
      dom.menuList.appendChild(btn);
      return { el: btn, activate: ctrl.activate };
    });

    state.rows = [menuRow, mediaRow, libraryRow];

    const containers = [null, dom.rowMedia, dom.rowLibrary];
    state.rows.forEach((row, rIdx) => {
      const container = containers[rIdx];
      if (!container) return;
      row.forEach((item, cIdx) => {
        item.el.addEventListener('click', () => {
          focusHomeTile(rIdx, cIdx);
          pulsePress(item.el);
          item.activate();
        });
        container.appendChild(item.el);
      });
    });

    focusHomeTile(1, 0);
  }

  // Local Files Overlay
  async function openFilesOverlay(path, pushHistory = false) {
    state.mode = 'files';
    dom.overlayFiles.classList.remove('hidden');
    if (pushHistory && state.files.path !== undefined) {
      state.files.history.push(state.files.path);
    } else if (!path) {
      state.files.history = [];
    }
    dom.filesBreadcrumbs.textContent = path || 'Root Media Directories';
    dom.filesList.innerHTML = '<div class="empty-note">Loading…</div>';

    try {
      const query = path ? `?path=${encodeURIComponent(path)}` : '';
      const data = await apiGet(`/api/files${query}`);
      const currentPath = data.path ?? path ?? '';
      const parentPath = data.parent ?? null;
      const rawEntries = Array.isArray(data) ? data : (data.entries || data.items || []);

      const entries = rawEntries.map((e) => ({
        name: e.name || e.path?.split('/').pop() || 'Item',
        path: e.path,
        isDir: Boolean(e.is_dir ?? e.isDir ?? e.type === 'dir'),
        meta: e.size_human || e.size || (e.is_dir || e.isDir || e.type === 'dir' ? 'Folder' : 'Media')
      }));

      state.files.path = currentPath;
      state.files.parent = parentPath;
      state.files.entries = entries;
      state.files.index = 0;
      dom.filesBreadcrumbs.textContent = currentPath || 'Root Media Directories';
      renderFilesList();
    } catch (err) {
      state.files.entries = [];
      dom.filesList.innerHTML = `<div class="empty-note">Could not load files (${escapeHtml(err.message)}).</div>`;
    }
  }

  function renderFilesList() {
    dom.filesList.innerHTML = '';
    if (!state.files.entries.length) {
      dom.filesList.innerHTML = '<div class="empty-note">This folder is empty. Press Escape or Backspace to go back.</div>';
      return;
    }

    state.files.entries.forEach((entry, idx) => {
      const isAudio = !entry.isDir && /\.(mp3|flac|aac|wav|ogg|m4a|opus|wma)$/i.test(entry.name);
      const icon = entry.isDir ? ICONS.files : (isAudio ? ICONS.music : ICONS.film);
      const row = el(
        'div',
        'list-item',
        `<div class="list-item-left"><span class="list-icon-badge">${icon}</span><span class="list-item-name">${escapeHtml(entry.name)}</span></div>
         <span class="list-badge">${escapeHtml(entry.isDir ? 'Folder' : String(entry.meta))}</span>`
      );
      row.addEventListener('click', () => {
        state.files.index = idx;
        updateListFocus(dom.filesList, state.files.index);
        pulsePress(row);
        activateFileEntry(entry);
      });
      dom.filesList.appendChild(row);
    });
    updateListFocus(dom.filesList, state.files.index);
  }

  function activateFileEntry(entry) {
    if (!entry) return;
    if (entry.isDir) {
      openFilesOverlay(entry.path, true);
    } else {
      launchTarget(entry.name, { id: 'mpv', target: entry.path });
    }
  }

  function stepBackFiles() {
    if (state.files.history.length > 0) {
      const prev = state.files.history.pop();
      openFilesOverlay(prev, false);
    } else {
      state.files.history = [];
      dom.overlayFiles.classList.add('hidden');
      state.mode = 'home';
    }
  }

  // IPTV Overlay (supports Category -> Channel browsing + instant search)
  let iptvSearchTimer = null;

  async function openIptvOverlay(group = null, query = '', keepInputFocus = false) {
    state.mode = 'iptv';
    state.iptv.group = group;
    state.iptv.query = query;
    dom.overlayIptv.classList.remove('hidden');
    if (dom.iptvSearch && !keepInputFocus) {
      dom.iptvSearch.value = query;
      dom.iptvSearch.blur();
    }
    const crumbs = dom.overlayIptv.querySelector('.breadcrumbs');
    if (crumbs) {
      if (query) {
        crumbs.textContent = group ? `Search "${query}" in ${group}` : `Search "${query}"`;
      } else {
        crumbs.textContent = group ? `Live Streams / ${group}` : 'Live Streams';
      }
    }
    dom.iptvList.innerHTML = '<div class="empty-note">Loading channels…</div>';

    try {
      const params = new URLSearchParams();
      if (group) params.set('group', group);
      if (query) params.set('q', query);
      const qs = params.toString() ? `?${params.toString()}` : '';
      const data = await apiGet(`/api/iptv${qs}`);
      if (data.mode === 'groups' && Array.isArray(data.groups)) {
        state.iptv.view = 'groups';
        state.iptv.channels = data.groups.map((g) => ({
          name: g.name,
          isGroup: true,
          badge: `${g.count} channels`
        }));
      } else {
        state.iptv.view = 'channels';
        const channels = Array.isArray(data) ? data : (data.channels || []);
        state.iptv.channels = channels.map((ch) => ({
          name: ch.name || ch.title || 'Channel',
          group: ch.group || ch.category || 'Live TV',
          url: ch.url,
          isGroup: false
        }));
      }
      state.iptv.index = 0;
      renderIptvList();
    } catch (err) {
      state.iptv.channels = [];
      dom.iptvList.innerHTML = `<div class="empty-note">Could not load IPTV channels (${escapeHtml(err.message)}).</div>`;
    }
  }

  if (dom.iptvSearch) {
    dom.iptvSearch.addEventListener('input', () => {
      clearTimeout(iptvSearchTimer);
      const q = dom.iptvSearch.value.trim();
      iptvSearchTimer = setTimeout(() => {
        openIptvOverlay(state.iptv.group, q, true);
      }, 160);
    });
  }

  function renderIptvList() {
    dom.iptvList.innerHTML = '';
    if (!state.iptv.channels.length) {
      dom.iptvList.innerHTML =
        '<div class="empty-note">No IPTV channels configured yet.<br><br>Add your <code>.m3u</code> playlist URL or file path to <code>iptv_playlists</code> in <code>~/tv-launcher/config.json</code>, then reopen this menu.</div>';
      return;
    }

    state.iptv.channels.forEach((item, idx) => {
      const icon = item.isGroup ? ICONS.files : ICONS.iptv;
      const badge = item.isGroup ? item.badge : item.group;
      const row = el(
        'div',
        'list-item',
        `<div class="list-item-left"><span class="list-icon-badge">${icon}</span><span class="list-item-name">${escapeHtml(item.name)}</span></div>
         <span class="list-badge">${escapeHtml(badge)}</span>`
      );
      row.addEventListener('click', () => {
        state.iptv.index = idx;
        updateListFocus(dom.iptvList, state.iptv.index);
        pulsePress(row);
        if (item.isGroup) {
          openIptvOverlay(item.name);
        } else {
          launchTarget(item.name, { id: 'mpv', target: item.url });
        }
      });
      dom.iptvList.appendChild(row);
    });
    updateListFocus(dom.iptvList, state.iptv.index);
  }

  function updateListFocus(container, index) {
    const items = container.querySelectorAll('.list-item');
    items.forEach((item, idx) => {
      const active = idx === index;
      item.classList.toggle('is-focused', active);
      if (active) item.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'auto' });
    });
  }

  // Remote Key Tester
  function openKeyTester() {
    state.mode = 'keys';
    state.keyTesterEscCount = 0;
    dom.ktKey.textContent = 'Press any key…';
    dom.ktCode.textContent = '—';
    dom.ktKeycode.textContent = '—';
    dom.keytesterEscHint.textContent = 'Press Escape twice to close';
    dom.overlayKeys.classList.remove('hidden');
  }

  function closeKeyTester() {
    dom.overlayKeys.classList.add('hidden');
    state.mode = 'home';
  }

  function stepGridIndex(idx, len, key, cols = 2) {
    if (key === 'ArrowRight') return Math.min(len - 1, idx + 1);
    if (key === 'ArrowLeft') return Math.max(0, idx - 1);
    if (key === 'ArrowDown') return idx + cols < len ? idx + cols : len - 1;
    if (key === 'ArrowUp') return Math.max(0, idx - cols);
    return idx;
  }

  // Global Keyboard / D-Pad Controller
  function handleKeyDown(e) {
    if (state.mode === 'keys') {
      e.preventDefault();
      dom.ktKey.textContent = e.key === ' ' ? 'Space (" ")' : e.key;
      dom.ktCode.textContent = e.code || '—';
      dom.ktKeycode.textContent = String(e.keyCode ?? '—');

      if (e.key === 'Escape') {
        state.keyTesterEscCount += 1;
        if (state.keyTesterEscCount >= 2) {
          closeKeyTester();
        } else {
          dom.keytesterEscHint.textContent = 'Press Escape once more to close (1/2)';
        }
      } else {
        state.keyTesterEscCount = 0;
        dom.keytesterEscHint.textContent = 'Press Escape twice to close';
      }
      return;
    }

    if (state.mode === 'iptv') {
      const inSearch = dom.iptvSearch && document.activeElement === dom.iptvSearch;
      if (inSearch) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          dom.iptvSearch.blur();
          if (state.iptv.channels.length > 0) {
            state.iptv.index = 0;
            SFX.move();
            updateListFocus(dom.iptvList, 0);
          }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          dom.iptvSearch.blur();
          if (state.iptv.channels.length > 0) {
            const ch = state.iptv.channels[0];
            const rows = dom.iptvList.querySelectorAll('.list-item');
            pulsePress(rows[0]);
            if (ch.isGroup) openIptvOverlay(ch.name);
            else launchTarget(ch.name || 'Channel', { id: 'mpv', target: ch.url });
          }
        } else if (e.key === 'Escape') {
          e.preventDefault();
          SFX.back();
          if (dom.iptvSearch.value) {
            dom.iptvSearch.value = '';
            dom.iptvSearch.blur();
            openIptvOverlay(state.iptv.group, '');
          } else {
            dom.iptvSearch.blur();
            dom.overlayIptv.classList.add('hidden');
            state.mode = 'home';
          }
        }
        return;
      }

      // Start typing any character to immediately search channels
      if (dom.iptvSearch && e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
        dom.iptvSearch.focus();
        return;
      }
    }

    const navKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Escape', 'Backspace', 'BrowserBack', 'Home'];
    if (!navKeys.includes(e.key)) return;
    e.preventDefault();

    if (state.mode === 'menu') {
      const len = state.menu.items.length;
      if (e.key === 'ArrowDown' && len > 0) {
        const next = Math.min(len - 1, state.menu.index + 1);
        if (next !== state.menu.index) SFX.move();
        state.menu.index = next;
        updateMenuFocus();
      } else if (e.key === 'ArrowUp' && len > 0) {
        const next = Math.max(0, state.menu.index - 1);
        if (next !== state.menu.index) SFX.move();
        state.menu.index = next;
        updateMenuFocus();
      } else if (e.key === 'Enter' && len > 0) {
        const item = state.menu.items[state.menu.index];
        if (item) {
          pulsePress(item.el);
          item.activate();
        }
      } else if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'BrowserBack' || e.key === 'Home' || e.key === 'ArrowLeft') {
        SFX.back();
        closeMenuOverlay();
      }
      return;
    }

    if (state.mode === 'confirm') {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        SFX.move();
        state.confirm.index = state.confirm.index === 0 ? 1 : 0;
        updateConfirmFocus();
      } else if (e.key === 'Enter') {
        const btn = state.confirm.index === 0 ? dom.btnConfirmCancel : dom.btnConfirmOk;
        pulsePress(btn);
        const cb = state.confirm.onConfirm;
        const confirmed = state.confirm.index === 1;
        closeConfirm();
        if (confirmed && cb) cb();
      } else if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'BrowserBack' || e.key === 'Home') {
        SFX.back();
        closeConfirm();
      }
      return;
    }

    if (state.mode === 'files') {
      const len = state.files.entries.length;
      if (len > 0 && ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
        const next = stepGridIndex(state.files.index, len, e.key);
        if (next !== state.files.index) SFX.move();
        state.files.index = next;
        updateListFocus(dom.filesList, state.files.index);
      } else if (e.key === 'Enter' && len > 0) {
        const rows = dom.filesList.querySelectorAll('.list-item');
        pulsePress(rows[state.files.index]);
        activateFileEntry(state.files.entries[state.files.index]);
      } else if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'BrowserBack') {
        SFX.back();
        stepBackFiles();
      } else if (e.key === 'Home') {
        SFX.back();
        state.files.history = [];
        dom.overlayFiles.classList.add('hidden');
        state.mode = 'home';
      }
      return;
    }

    if (state.mode === 'iptv') {
      const len = state.iptv.channels.length;
      if (e.key === 'ArrowUp' && state.iptv.index < 2 && dom.iptvSearch) {
        SFX.move();
        dom.iptvSearch.focus();
      } else if (len > 0 && ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
        const next = stepGridIndex(state.iptv.index, len, e.key);
        if (next !== state.iptv.index) SFX.move();
        state.iptv.index = next;
        updateListFocus(dom.iptvList, state.iptv.index);
      } else if (e.key === 'Enter' && len > 0) {
        const rows = dom.iptvList.querySelectorAll('.list-item');
        const ch = state.iptv.channels[state.iptv.index];
        pulsePress(rows[state.iptv.index]);
        if (ch.isGroup) {
          openIptvOverlay(ch.name);
        } else {
          launchTarget(ch.name || ch.title || 'Channel', { id: 'mpv', target: ch.url });
        }
      } else if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'BrowserBack') {
        SFX.back();
        if (state.iptv.group) {
          openIptvOverlay(null);
        } else {
          dom.overlayIptv.classList.add('hidden');
          state.mode = 'home';
        }
      } else if (e.key === 'Home') {
        SFX.back();
        state.iptv.group = null;
        dom.overlayIptv.classList.add('hidden');
        state.mode = 'home';
      }
      return;
    }

    // Home 2D spatial D-pad navigation (matches nearest horizontal center on Up/Down)
    const nearestColInRow = (targetRowIdx) => {
      const targetRow = state.rows[targetRowIdx];
      if (!targetRow || !targetRow.length) return 0;
      if (targetRow.length === 1) return 0;
      const cur = state.rows[state.rowIndex]?.[state.colIndex]?.el;
      if (!cur) return Math.min(state.colIndex, targetRow.length - 1);
      const curRect = cur.getBoundingClientRect();
      const curCenterX = curRect.left + curRect.width / 2;
      let bestIdx = 0;
      let bestDist = Infinity;
      targetRow.forEach((item, idx) => {
        const r = item.el.getBoundingClientRect();
        const dist = Math.abs((r.left + r.width / 2) - curCenterX);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = idx;
        }
      });
      return bestIdx;
    };

    if (e.key === 'Home') {
      focusHomeTile(1, 0);
    } else if (e.key === 'ArrowUp') {
      const nextRow = Math.max(0, state.rowIndex - 1);
      focusHomeTile(nextRow, nearestColInRow(nextRow));
    } else if (e.key === 'ArrowDown') {
      const nextRow = Math.min(state.rows.length - 1, state.rowIndex + 1);
      focusHomeTile(nextRow, nearestColInRow(nextRow));
    } else if (e.key === 'ArrowLeft') {
      focusHomeTile(state.rowIndex, state.colIndex - 1);
    } else if (e.key === 'ArrowRight') {
      focusHomeTile(state.rowIndex, state.colIndex + 1);
    } else if (e.key === 'Enter') {
      const active = state.rows[state.rowIndex]?.[state.colIndex];
      if (active) {
        pulsePress(active.el);
        active.activate();
      }
    }
  }

  dom.overlayMenu.addEventListener('click', (e) => {
    if (e.target === dom.overlayMenu) closeMenuOverlay();
  });

  dom.btnConfirmCancel.addEventListener('click', () => closeConfirm());
  dom.btnConfirmOk.addEventListener('click', () => {
    const cb = state.confirm.onConfirm;
    closeConfirm();
    if (cb) cb();
  });

  document.addEventListener('keydown', handleKeyDown);

  function runBootSequence() {
    const splash = document.getElementById('boot-splash');
    if (!splash) {
      document.body.classList.remove('is-booting');
      return;
    }

    const tiles = Array.from(document.querySelectorAll('.tile'));
    tiles.forEach((t, idx) => t.style.setProperty('--stagger', `${60 + idx * 55}ms`));

    let finished = false;
    const timers = [];

    const finishNow = () => {
      if (finished) return;
      finished = true;
      timers.forEach(clearTimeout);
      splash.classList.add('is-done');
      document.body.classList.remove('is-booting', 'is-revealing');
      tiles.forEach((t) => t.style.removeProperty('--stagger'));
      document.removeEventListener('keydown', skipOnKey, true);
    };

    const skipOnKey = () => finishNow();
    document.addEventListener('keydown', skipOnKey, true);

    // 1.1s delay so HDMI handshake from terminal mode completes before intro plays
    timers.push(setTimeout(() => {
      splash.classList.add('is-visible');
      SFX.boot();
    }, 1100));

    timers.push(setTimeout(() => {
      splash.classList.add('is-leaving');
      document.body.classList.remove('is-booting');
      document.body.classList.add('is-revealing');
    }, 1850));

    timers.push(setTimeout(finishNow, 2650));
  }

  async function init() {
    updateClock();
    setInterval(updateClock, 15000);

    let config = FALLBACK_CONFIG;
    try {
      config = await apiGet('/api/config');
    } catch {
      // Use fallback config if API unavailable
    }

    buildDashboard(config);
    runBootSequence();
  }

  init();
})();
