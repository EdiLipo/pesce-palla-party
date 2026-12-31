// PESCE PALLA PARTY — Controller UI Reef Circolare, Lazy Theme Packs, Audio WebAPI, Bot Loop & Sync PeerJS
(function () {
  'use strict';

  const E = window.PufferEngine;
  const CFG = E.GAME_CONFIG;
  const Loader = window.PufferPackLoader;
  const Manifest = Loader.getManifest();
  const dbIndex = Loader.getRegistry();

  // =========================================================================
  // STATO LOCALE
  // =========================================================================
  let myId = 'host_' + Math.random().toString(36).slice(2, 8);
  let myAvatar = CFG.AVATAR_OPTIONS[0];
  let sfxOn = true;
  let audioCtx = null;

  let role = 'local'; // 'host' | 'guest' | 'local'
  let matchState = null;
  let lobbyPlayers = [];
  let selectedPackIds = new Set(Manifest.PACKS.map(p => p.id)); // Default: tutti i pacchetti del manifest
  let catalogActivePack = E.THEME_PACKS.ALL;
  let isLaunching = false;
  let launchGeneration = 0;

  let tickTimer = null;
  let botTimer = null;
  let boomTimer = null;
  let lastBeatAt = 0;
  let lastTypingSentAt = 0;
  let lastRenderedRound = 0;
  let lastRenderedCategoryId = null;
  let wasMyTurnRendered = false;
  let prewriteDraft = '';
  let clockOffsetMs = 0;
  let seatCoordsMap = new Map();
  let lastAnswerBubbles = new Map();
  let lastHandledFeedbackAt = 0;
  let lastHandledRejectedAt = 0;

  const $ = id => document.getElementById(id);

  // =========================================================================
  // SAFE STORAGE
  // =========================================================================
  const mem = {};
  function savePref(k, v) { try { localStorage.setItem(k, v); } catch { mem[k] = v; } }
  function loadPref(k, def) { try { return localStorage.getItem(k) ?? def; } catch { return mem[k] ?? def; } }

  function loadRecentCategoryIds() {
    try {
      const raw = loadPref('pescepalla_recent_cats', '[]');
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.filter(x => typeof x === 'string') : [];
    } catch {
      return [];
    }
  }
  function saveRecentCategoryIds(ids) {
    if (!Array.isArray(ids)) return;
    savePref('pescepalla_recent_cats', JSON.stringify(ids.slice(-CFG.RECENT_CATEGORY_HISTORY_LIMIT)));
  }
  function loadSessionTopicFamilies() {
    try {
      const raw = sessionStorage.getItem('pescepalla_session_families') || '[]';
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.filter(x => typeof x === 'string') : [];
    } catch {
      return [];
    }
  }
  function saveSessionTopicFamilies(fams) {
    if (!Array.isArray(fams)) return;
    try { sessionStorage.setItem('pescepalla_session_families', JSON.stringify(fams)); } catch {}
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // =========================================================================
  // WEB AUDIO SFX
  // =========================================================================
  function getAudio() {
    if (!sfxOn) return null;
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }
  function tone(freq, dur, type = 'sine', vol = 0.08, slide = null) {
    const ctx = getAudio();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }
  const SFX = {
    tick: urgency => tone(220 + urgency * 280, 0.05, 'triangle', 0.045 + urgency * 0.05),
    pass: tier => {
      if (tier === E.RARITY_TIERS.LEGGENDARIO) {
        tone(523, 0.1, 'triangle', 0.11);
        setTimeout(() => tone(659, 0.1, 'triangle', 0.11), 80);
        setTimeout(() => tone(784, 0.12, 'triangle', 0.11), 160);
        setTimeout(() => tone(1046, 0.28, 'sine', 0.13), 240);
      } else if (tier === E.RARITY_TIERS.RARO) {
        tone(523, 0.09, 'sine', 0.1);
        setTimeout(() => tone(784, 0.16, 'sine', 0.1), 75);
      } else if (tier === E.RARITY_TIERS.NON_COMUNE) {
        tone(440, 0.08, 'sine', 0.09);
        setTimeout(() => tone(620, 0.12, 'sine', 0.09), 65);
      } else {
        tone(480, 0.09, 'sine', 0.08, 660);
      }
    },
    myTurn: () => {
      tone(587, 0.08, 'triangle', 0.09);
      setTimeout(() => tone(880, 0.14, 'sine', 0.11), 70);
    },
    buzz: () => {
      tone(165, 0.16, 'sawtooth', 0.11, 105);
      setTimeout(() => tone(125, 0.18, 'sawtooth', 0.1, 88), 90);
    },
    boom: () => {
      tone(150, 0.35, 'sawtooth', 0.16, 42);
      setTimeout(() => tone(95, 0.42, 'square', 0.14, 34), 60);
    },
    win: () => {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.11), i * 110));
    },
  };

  // =========================================================================
  // UI HELPERS & FX
  // =========================================================================
  function toast(msg, ms = CFG.TOAST_DEFAULT_MS) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add('hidden'), ms);
  }

  function showScreen(name) {
    $('lobby-screen').classList.toggle('hidden', name !== 'lobby');
    $('waiting-screen').classList.toggle('hidden', name !== 'waiting');
    $('arena-screen').classList.toggle('hidden', name !== 'arena');
    $('results-screen').classList.toggle('hidden', name !== 'results');
    $('leave-btn').classList.toggle('hidden', name === 'lobby');
  }

  function spawnBubbles() {
    const wrap = $('bubbles-bg');
    wrap.innerHTML = '';
    for (let i = 0; i < CFG.BUBBLES_BG_COUNT; i++) {
      const b = document.createElement('div');
      const sz = 10 + Math.random() * 38;
      b.className = 'bubble';
      b.style.width = `${sz}px`;
      b.style.height = `${sz}px`;
      b.style.left = `${Math.random() * 100}%`;
      b.style.animationDuration = `${9 + Math.random() * 13}s`;
      b.style.animationDelay = `${Math.random() * 9}s`;
      wrap.appendChild(b);
    }
  }

  function getPedestalSvg(isActive, isEliminated) {
    const body = isEliminated ? '#1e293b' : (isActive ? '#1b4965' : '#13314a');
    const top = isEliminated ? '#334155' : (isActive ? '#2c7da0' : '#1d4d70');
    const ledA = isEliminated ? '#334155' : (isActive ? '#ff5c8a' : '#38bdf8');
    const ledB = isEliminated ? '#334155' : (isActive ? '#ffd43b' : '#2dd4bf');
    return `<svg class="seat-pedestal" viewBox="0 0 80 30" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="40" cy="24" rx="34" ry="6" fill="rgba(0,0,0,0.45)"/>
      <path d="M12 12 L68 12 L74 23 Q40 29 6 23 Z" fill="${body}" stroke="#020c17" stroke-width="2.5"/>
      <ellipse cx="40" cy="12" rx="28" ry="8" fill="${top}" stroke="#020c17" stroke-width="2.5"/>
      <rect x="26" y="19" width="7" height="3.5" rx="1" fill="${ledA}"/>
      <rect x="36.5" y="19.5" width="7" height="3.5" rx="1" fill="${ledB}"/>
      <rect x="47" y="19" width="7" height="3.5" rx="1" fill="${ledA}"/>
    </svg>`;
  }

  function spawnPassRipple(xPct, yPct, color = '#38bdf8') {
    const layer = $('fx-layer');
    if (!layer) return;
    const el = document.createElement('div');
    el.className = 'fx-ripple';
    el.style.left = `${xPct}%`;
    el.style.top = `${yPct}%`;
    el.style.borderColor = color;
    layer.appendChild(el);
    setTimeout(() => el.remove(), CFG.FX_RIPPLE_MS);
  }

  function spawnScoreFloat(xPct, yPct, text, tier) {
    const layer = $('fx-layer');
    if (!layer) return;
    const el = document.createElement('div');
    el.className = `fx-score tier-${tier}`;
    el.style.left = `${xPct}%`;
    el.style.top = `${Math.max(10, yPct - 10)}%`;
    el.textContent = text;
    layer.appendChild(el);
    setTimeout(() => el.remove(), CFG.FX_SCORE_MS);
  }

  function spawnBurstParticles(xPct, yPct, type) {
    const layer = $('fx-layer');
    if (!layer) return;
    const count = type === 'BOOM'
      ? CFG.FX_PARTICLES_BOOM
      : (type === E.RARITY_TIERS.LEGGENDARIO ? CFG.FX_PARTICLES_LEGENDARY : CFG.FX_PARTICLES_RARE);
    const palette = type === 'BOOM'
      ? ['#ff5c8a', '#fb923c', '#fde047', '#ffffff', '#38bdf8']
      : (type === E.RARITY_TIERS.LEGGENDARIO ? ['#fde047', '#f59e0b', '#ffffff', '#fef08a'] : ['#c084fc', '#e9d5ff', '#38bdf8']);
    for (let i = 0; i < count; i++) {
      const p = document.createElement('div');
      p.className = 'fx-particle';
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
      const dist = (type === 'BOOM' ? 68 : 44) + Math.random() * 44;
      p.style.left = `${xPct}%`;
      p.style.top = `${yPct}%`;
      p.style.background = palette[i % palette.length];
      p.style.setProperty('--dx', `${Math.round(Math.cos(angle) * dist)}px`);
      p.style.setProperty('--dy', `${Math.round(Math.sin(angle) * dist)}px`);
      layer.appendChild(p);
      setTimeout(() => p.remove(), CFG.FX_PARTICLE_MS);
    }
  }

  function triggerAcceptedFx(fb) {
    if (!fb || fb.type !== 'ACCEPTED' || fb.at === lastHandledFeedbackAt) return;
    lastHandledFeedbackAt = fb.at;
    lastAnswerBubbles.set(fb.playerId, {
      text: `${fb.canonical} +${fb.points}`,
      tier: fb.tier,
      until: Date.now() + CFG.BUBBLE_DISPLAY_MS,
    });
    const pos = seatCoordsMap.get(fb.playerId) || { x: 50, y: 50 };
    const bonusTxt = fb.extraHeart
      ? `+${fb.points} • +${fb.extraHeartsEarned || 1} ❤️!`
      : (fb.tier === E.RARITY_TIERS.LEGGENDARIO
        ? `+${fb.points} LEGGENDARIO!`
        : (fb.tier === E.RARITY_TIERS.RARO ? `+${fb.points} RARO!` : `+${fb.points}`));
    spawnPassRipple(pos.x, pos.y, fb.extraHeart ? '#ff5c8a' : (fb.tier === E.RARITY_TIERS.LEGGENDARIO ? '#fde047' : '#38bdf8'));
    spawnScoreFloat(pos.x, pos.y, bonusTxt, fb.tier);
    if (fb.extraHeart || fb.tier === E.RARITY_TIERS.RARO || fb.tier === E.RARITY_TIERS.LEGGENDARIO) {
      spawnBurstParticles(pos.x, pos.y, fb.extraHeart ? E.RARITY_TIERS.LEGGENDARIO : fb.tier);
    }
    triggerDockFlash('ok');
    spawnKbFloat(bonusTxt, fb.tier);
  }

  function triggerDockFlash(kind) {
    const dock = $('input-dock');
    const flash = $('screen-flash');
    if (dock) {
      dock.classList.remove('dock-err', 'dock-ok');
      void dock.offsetWidth;
      dock.classList.add(kind === 'err' ? 'dock-err' : 'dock-ok');
    }
    if (flash && kind === 'err') {
      flash.classList.remove('flash-err');
      void flash.offsetWidth;
      flash.classList.add('flash-err');
    }
  }

  function triggerRejectedFx(fb) {
    if (!fb || (fb.type !== 'INVALID' && fb.type !== 'DUPLICATE' && fb.type !== 'EMPTY')) return;
    if (fb.at === lastHandledRejectedAt) return;
    lastHandledRejectedAt = fb.at;
    const form = $('answer-form');
    if (form) {
      form.classList.remove('shake');
      void form.offsetWidth;
      form.classList.add('shake');
    }
    triggerDockFlash('err');
  }

  function spawnKbFloat(text, tier) {
    const layer = $('kb-fx-layer');
    if (!layer) return;
    const el = document.createElement('div');
    el.className = `kb-float-badge tier-${tier}`;
    el.textContent = text;
    layer.appendChild(el);
    setTimeout(() => el.remove(), CFG.FX_SCORE_MS);
  }

  // =========================================================================
  // THEME PACK SELECTOR & CATALOG MODAL
  // =========================================================================
  function isAllPacksSelected() {
    return selectedPackIds.size === Manifest.PACKS.length;
  }

  function persistPackSelection() {
    const payload = isAllPacksSelected() ? [E.THEME_PACKS.ALL] : [...selectedPackIds];
    savePref('pescepalla_packs', JSON.stringify(payload));
  }

  function loadSavedPackSelection() {
    const raw = loadPref('pescepalla_packs', '');
    if (!raw) return;
    try {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        if (arr.includes(E.THEME_PACKS.ALL)) {
          selectedPackIds = new Set(Manifest.PACKS.map(p => p.id));
          return;
        }
        const valid = arr.filter(id => Boolean(Manifest.PACK_BY_ID[id]));
        if (valid.length > 0) {
          selectedPackIds = new Set(valid);
        }
      }
    } catch {}
  }

  function getItalianPluralArticle(count) {
    // In Italian, definite plural article before numerals starting with vowel sound (8, 11, 80-89, 800-899) is "gli"
    const s = String(count);
    return (s === '11' || s.startsWith('8')) ? 'gli' : 'i';
  }

  function updateDbStatsBadge() {
    const stats = Loader.getPackStats();
    const base = `📦 ${stats.packs.length} Pacchetti • ${stats.totalPlanned} Categorie (${stats.totalReady} pronte)`;
    const loadedExtra = stats.loadedAnswersCount > 0
      ? ` • ${stats.loadedAnswersCount.toLocaleString('it-IT')} risposte ⚡`
      : ' • Caricamento Lazy ⚡';
    $('db-stats-badge').textContent = base + loadedExtra;
  }

  function renderPackSelector() {
    const stats = Loader.getPackStats();
    const grid = $('pack-grid');
    grid.innerHTML = '';

    const allBtn = $('packs-select-all-btn');
    allBtn.classList.toggle('active', isAllPacksSelected());

    let selectedReady = 0;
    let selectedPlanned = 0;
    const regularPacks = stats.packs.filter(p => !p.featured);
    const trailingFullPackId = (regularPacks.length % 2 === 1)
      ? regularPacks[regularPacks.length - 1].id
      : null;

    stats.packs.forEach(p => {
      const isSelected = selectedPackIds.has(p.id);
      if (isSelected) {
        selectedReady += p.readyCount;
        selectedPlanned += p.targetCount;
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      const isFullWidth = Boolean(p.featured) || p.id === trailingFullPackId;
      btn.className = 'pack-chip'
        + (p.featured ? ' pack-chip-mega' : '')
        + (isFullWidth && !p.featured ? ' pack-chip-full' : '')
        + (isSelected ? ' selected' : '');
      btn.dataset.packId = p.id;
      btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
      btn.title = `${p.name} — ${p.readyCount}/${p.targetCount} categorie pronte`;

      const main = document.createElement('span');
      main.className = 'pack-chip-main';
      const icon = document.createElement('span');
      icon.className = 'pack-chip-icon';
      icon.textContent = p.icon;
      const name = document.createElement('span');
      name.className = 'pack-chip-name';
      name.textContent = p.featured ? p.name : p.shortName;
      main.appendChild(icon);
      main.appendChild(name);

      const meta = document.createElement('span');
      meta.className = 'pack-chip-meta';
      meta.textContent = `${p.readyCount}/${p.targetCount}${p.loaded ? '⚡' : ''}`;

      btn.appendChild(main);
      btn.appendChild(meta);
      btn.onclick = () => togglePackSelection(p.id);
      grid.appendChild(btn);
    });

    const catBtn = $('open-catalog-btn');
    if (catBtn) catBtn.textContent = `📋 ${stats.totalPlanned} Categorie`;

    const summary = $('pack-summary-line');
    if (isAllPacksSelected()) {
      const art = getItalianPluralArticle(stats.packs.length);
      summary.textContent = `Attivi: Tutti ${art} ${stats.packs.length} pacchetti (${selectedReady} categorie pronte su ${selectedPlanned})`;
    } else {
      const names = stats.packs.filter(p => selectedPackIds.has(p.id)).map(p => p.shortName).join(', ');
      summary.textContent = `Attivi (${selectedPackIds.size}): ${names} • ${selectedReady}/${selectedPlanned} pronte`;
    }

    updateDbStatsBadge();
  }

  function togglePackSelection(packId) {
    if (selectedPackIds.has(packId)) {
      if (selectedPackIds.size <= 1) {
        toast('Seleziona almeno 1 pacchetto tematico!');
        return;
      }
      selectedPackIds.delete(packId);
    } else {
      selectedPackIds.add(packId);
    }
    persistPackSelection();
    renderPackSelector();
  }

  function selectAllPacks() {
    selectedPackIds = new Set(Manifest.PACKS.map(p => p.id));
    persistPackSelection();
    renderPackSelector();
  }

  function renderCatalogModal() {
    const stats = Loader.getPackStats();
    $('catalog-title').textContent = `📋 CATALOGO ${stats.totalPlanned} CATEGORIE`;
    $('catalog-subtitle').textContent = `${stats.packs.length} Pacchetti • ${stats.totalPlanned} Categorie (${stats.totalReady} pronte ora, ${stats.totalPlanned - stats.totalReady} dataset in costruzione)`;

    const tabs = $('catalog-tabs');
    tabs.innerHTML = '';
    const allTab = document.createElement('button');
    allTab.type = 'button';
    allTab.className = 'mini-pill-btn' + (catalogActivePack === E.THEME_PACKS.ALL ? ' active' : '');
    allTab.textContent = `🎲 Tutte (${stats.totalPlanned})`;
    allTab.onclick = () => { catalogActivePack = E.THEME_PACKS.ALL; renderCatalogModal(); };
    tabs.appendChild(allTab);

    stats.packs.forEach(p => {
      const tb = document.createElement('button');
      tb.type = 'button';
      tb.className = 'mini-pill-btn' + (catalogActivePack === p.id ? ' active' : '');
      tb.textContent = `${p.icon} ${p.shortName} (${p.targetCount})`;
      tb.onclick = () => { catalogActivePack = p.id; renderCatalogModal(); };
      tabs.appendChild(tb);
    });

    const query = E.normalizeItalian($('catalog-search').value || '');
    const listEl = $('catalog-list');
    listEl.innerHTML = '';

    const filtered = Manifest.CATEGORIES.filter(cat => {
      if (catalogActivePack !== E.THEME_PACKS.ALL && cat.packId !== catalogActivePack) return false;
      if (!query) return true;
      const hay = E.normalizeItalian(`${cat.prompt} ${cat.dataSource} ${Manifest.PACK_BY_ID[cat.packId]?.name || ''}`);
      return hay.includes(query);
    });

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.style.cssText = 'text-align:center;color:var(--text-dim);padding:20px;font-weight:800;';
      empty.textContent = 'Nessuna categoria trovata per questa ricerca.';
      listEl.appendChild(empty);
      return;
    }

    filtered.forEach(cat => {
      const pack = Manifest.PACK_BY_ID[cat.packId];
      const isReady = cat.status === Manifest.DATASET_STATUS.READY;
      const row = document.createElement('div');
      row.className = 'catalog-row';

      const main = document.createElement('div');
      main.className = 'catalog-row-main';
      const pr = document.createElement('div');
      pr.className = 'catalog-row-prompt';
      pr.textContent = `${cat.icon} ${cat.prompt}`;
      const sub = document.createElement('div');
      sub.className = 'catalog-row-sub';
      sub.textContent = `${pack ? pack.name : cat.packId} • Fonte: ${cat.dataSource}`;
      main.appendChild(pr);
      main.appendChild(sub);

      const badge = document.createElement('span');
      badge.className = 'status-badge ' + (isReady ? 'ready' : 'pending');
      badge.textContent = isReady ? '✅ Pronta' : '🔨 Dataset';

      row.appendChild(main);
      row.appendChild(badge);
      listEl.appendChild(row);
    });
  }

  function openCatalogModal() {
    $('catalog-modal').classList.remove('hidden');
    renderCatalogModal();
  }

  function closeCatalogModal() {
    $('catalog-modal').classList.add('hidden');
  }

  function readSettings() {
    const packs = isAllPacksSelected() ? [E.THEME_PACKS.ALL] : [...selectedPackIds];
    return {
      startingHearts: Number($('set-hearts').value) || CFG.DEFAULT_HEARTS,
      safetyBufferSec: Number($('set-buffer').value) || (CFG.DEFAULT_SAFETY_BUFFER_MS / 1000),
      selectedPacks: packs,
      categoryGroup: packs.length === 1 ? packs[0] : E.THEME_PACKS.ALL,
    };
  }

  function renderHearts(h, maxH) {
    let out = '';
    for (let i = 0; i < maxH; i++) out += i < h ? '🩷' : '🖤';
    return out;
  }

  function clearLoops() {
    clearInterval(tickTimer);
    clearTimeout(botTimer);
    clearTimeout(boomTimer);
    tickTimer = null;
    botTimer = null;
    boomTimer = null;
  }

  function getInviteUrl(code) {
    const u = new URL(window.location.href);
    u.searchParams.set('room', code);
    return u.toString();
  }

  function nowAuthoritative() {
    return Date.now() + (role === 'guest' ? clockOffsetMs : 0);
  }

  // =========================================================================
  // BROADCAST & SYNC (HOST -> GUESTS)
  // =========================================================================
  function sendStateToGuests() {
    if (role !== 'host' || !window.PufferNet) return;
    window.PufferNet.broadcast({
      type: 'STATE',
      hostNow: Date.now(),
      state: matchState,
      lobbyPlayers,
    });
  }

  // =========================================================================
  // LOBBY & WAITING ROOM
  // =========================================================================
  function goHome() {
    launchGeneration += 1;
    clearLoops();
    if (window.PufferNet) window.PufferNet.destroy();
    role = 'local';
    matchState = null;
    lobbyPlayers = [];
    lastRenderedRound = 0;
    lastRenderedCategoryId = null;
    wasMyTurnRendered = false;
    prewriteDraft = '';
    lastAnswerBubbles.clear();
    $('top-room-chip').classList.add('hidden');
    $('lobby-error').textContent = '';
    renderPackSelector();
    document.body.classList.remove('keyboard-open', 'my-turn');
    showScreen('lobby');
  }

  function getMyInfo() {
    const nick = ($('nick-input').value || '').trim().slice(0, CFG.MAX_NICKNAME_LEN) || 'Giocatore';
    savePref('pescepalla_nick', nick);
    savePref('pescepalla_avatar', myAvatar);
    return { id: myId, name: nick, emoji: myAvatar, isBot: false, isHost: true };
  }

  function renderWaitingRoom(roomCode, isPassPhone) {
    showScreen('waiting');
    $('waiting-room-code').textContent = roomCode || 'LOCAL';
    $('room-share-box').classList.toggle('hidden', isPassPhone);
    $('pass-phone-setup').classList.toggle('hidden', !isPassPhone);
    $('top-room-chip').classList.toggle('hidden', isPassPhone);
    $('top-room-chip').textContent = `STANZA: ${roomCode}`;

    const isHost = role === 'host' || role === 'local';
    $('start-game-btn').classList.toggle('hidden', !isHost);
    $('add-bot-btn').classList.toggle('hidden', !isHost || isPassPhone);
    $('guest-wait-msg').classList.toggle('hidden', isHost);

    const list = $('waiting-players-list');
    list.innerHTML = '';
    $('waiting-count').textContent = lobbyPlayers.length;
    lobbyPlayers.forEach(p => {
      const card = document.createElement('div');
      card.className = 'wp-card';
      card.innerHTML = `<span style="font-size:24px;">${escapeHtml(p.emoji)}</span>
        <span>${escapeHtml(p.name)}${p.isHost ? ' 👑' : ''}${p.isBot ? ' 🤖' : ''}</span>`;
      list.appendChild(card);
    });
  }

  async function onCreateOnlineRoom() {
    $('lobby-error').textContent = '';
    if (!window.PufferNet.isAvailable()) {
      $('lobby-error').textContent = 'PeerJS non disponibile ora. Usa "Gioca contro i Bot" o "Un Solo Telefono"!';
      return;
    }
    const me = getMyInfo();
    const code = E.generateRoomCode();
    $('create-room-btn').disabled = true;
    try {
      await window.PufferNet.hostRoom(code, {
        onGuestOpen: () => sendStateToGuests(),
        onGuestMessage: (peerId, msg) => handleHostIncoming(peerId, msg),
        onGuestClose: peerId => handleGuestDisconnected(peerId),
      });
      role = 'host';
      lobbyPlayers = [me];
      renderWaitingRoom(code, false);
      toast(`Stanza ${code} creata! Copia il link per invitare gli amici.`);
    } catch (err) {
      $('lobby-error').textContent = 'Errore creazione stanza: ' + (err?.message || err);
    } finally {
      $('create-room-btn').disabled = false;
    }
  }

  async function onJoinOnlineRoom() {
    $('lobby-error').textContent = '';
    const code = ($('join-code-input').value || '').trim().toUpperCase();
    if (code.length !== CFG.ROOM_CODE_LEN) {
      $('lobby-error').textContent = `Inserisci un codice di ${CFG.ROOM_CODE_LEN} caratteri!`;
      return;
    }
    if (!window.PufferNet.isAvailable()) {
      $('lobby-error').textContent = 'PeerJS non disponibile ora.';
      return;
    }
    const me = getMyInfo();
    me.isHost = false;
    $('join-room-btn').disabled = true;
    try {
      const res = await window.PufferNet.joinRoom(code, {
        onHostMessage: msg => handleGuestIncoming(msg),
        onHostClose: () => {
          toast('Host disconnesso! Ritorno alla Lobby.');
          goHome();
        },
      });
      myId = res.peerId;
      role = 'guest';
      window.PufferNet.sendToHost({
        type: 'JOIN',
        player: { id: myId, name: me.name, emoji: me.emoji },
      });
      toast(`Connesso alla stanza ${code}!`);
    } catch (err) {
      $('lobby-error').textContent = err?.message || 'Impossibile entrare nella stanza.';
    } finally {
      $('join-room-btn').disabled = false;
    }
  }

  function handleHostIncoming(peerId, msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'JOIN') {
      if (lobbyPlayers.some(p => p.id === peerId)) return;
      if (lobbyPlayers.length >= CFG.MAX_PLAYERS) return;
      lobbyPlayers.push({
        id: peerId,
        name: String(msg.player?.name || 'Ospite').slice(0, CFG.MAX_NICKNAME_LEN),
        emoji: msg.player?.emoji || '🐙',
        isBot: false,
        isHost: false,
      });
      if (!matchState || matchState.phase === E.MATCH_PHASES.LOBBY) {
        renderWaitingRoom(window.PufferNet.getRoomCode(), false);
      }
      sendStateToGuests();
    } else if (msg.type === 'TYPING' && matchState && matchState.phase === E.MATCH_PHASES.PLAYING) {
      const active = E.getActivePlayer(matchState);
      if (active && active.id === peerId) {
        matchState.liveTyping = String(msg.text || '').slice(0, CFG.MAX_TYPING_PREVIEW_LEN);
        renderLiveTyping();
        window.PufferNet.broadcast({ type: 'TYPING', text: matchState.liveTyping });
      }
    } else if (msg.type === 'SUBMIT' && matchState) {
      processTurnSubmission(peerId, msg.text || '');
    }
  }

  function handleGuestDisconnected(peerId) {
    lobbyPlayers = lobbyPlayers.filter(p => p.id !== peerId);
    if (!matchState || matchState.phase === E.MATCH_PHASES.LOBBY) {
      renderWaitingRoom(window.PufferNet.getRoomCode(), false);
      sendStateToGuests();
      return;
    }
    if (matchState.phase === E.MATCH_PHASES.FINISHED) {
      sendStateToGuests();
      return;
    }
    const dc = E.handlePlayerDisconnect(matchState, peerId, Date.now());
    if (dc.finished) {
      clearTimeout(botTimer);
      clearTimeout(boomTimer);
      SFX.win();
      if (role === 'host') window.PufferNet.broadcast({ type: 'SFX', name: 'win' });
      sendStateToGuests();
      renderResults();
      return;
    }
    renderArena();
    if (dc.wasActive) {
      if (canIControlActive()) $('answer-input').focus();
      scheduleBotIfActive();
    }
    sendStateToGuests();
  }

  function handleGuestIncoming(msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'TYPING') {
      if (matchState) {
        matchState.liveTyping = msg.text || '';
        renderLiveTyping();
      }
      return;
    }
    if (msg.type === 'SFX') {
      if (msg.name === 'pass') SFX.pass(msg.tier);
      else if (msg.name === 'buzz') SFX.buzz();
      else if (msg.name === 'boom') { SFX.boom(); spawnBurstParticles(50, 50, 'BOOM'); }
      else if (msg.name === 'win') SFX.win();
      return;
    }
    if (msg.type === 'STATE') {
      if (typeof msg.hostNow === 'number') {
        clockOffsetMs = msg.hostNow - Date.now();
      }
      if (Array.isArray(msg.lobbyPlayers)) lobbyPlayers = msg.lobbyPlayers;
      matchState = msg.state;

      if (!matchState || matchState.phase === E.MATCH_PHASES.LOBBY) {
        renderWaitingRoom(window.PufferNet.getRoomCode(), false);
      } else if (matchState.phase === E.MATCH_PHASES.FINISHED) {
        renderResults();
      } else {
        renderArena();
        ensureTickLoop();
      }
    }
  }

  async function onPlayBots() {
    clearLoops();
    if (window.PufferNet) window.PufferNet.destroy();
    role = 'local';
    const me = getMyInfo();
    const bots = CFG.BOT_ROSTER.slice(0, CFG.DEFAULT_BOT_COUNT).map((b, i) => ({
      id: `bot_${i}`,
      name: b.name,
      emoji: b.emoji,
      isBot: true,
      isHost: false,
      tierWeights: b.tierWeights,
    }));
    lobbyPlayers = [me, ...bots];
    await launchMatch(E.GAME_MODES.BOTS, 'BOT', $('play-bots-btn'));
  }

  function onPassPhoneLobby() {
    clearLoops();
    if (window.PufferNet) window.PufferNet.destroy();
    role = 'local';
    const me = getMyInfo();
    lobbyPlayers = [
      me,
      { id: 'local_2', name: 'Amico 2', emoji: '🐙', isBot: false, isHost: false },
    ];
    renderWaitingRoom('LOCAL', true);
  }

  function addBotToWaiting() {
    if (lobbyPlayers.length >= CFG.MAX_PLAYERS) return;
    const idx = lobbyPlayers.filter(p => p.isBot).length % CFG.BOT_ROSTER.length;
    const b = CFG.BOT_ROSTER[idx];
    lobbyPlayers.push({
      id: `bot_${Date.now()}_${idx}`,
      name: b.name,
      emoji: b.emoji,
      isBot: true,
      isHost: false,
      tierWeights: b.tierWeights,
    });
    renderWaitingRoom(window.PufferNet.getRoomCode(), false);
    sendStateToGuests();
  }

  function addLocalPlayer() {
    const inp = $('local-player-name');
    const name = inp.value.trim().slice(0, CFG.MAX_NICKNAME_LEN);
    if (!name) return;
    if (lobbyPlayers.length >= CFG.MAX_PLAYERS) {
      toast('Massimo giocatori raggiunto!');
      return;
    }
    const emoji = CFG.AVATAR_OPTIONS[lobbyPlayers.length % CFG.AVATAR_OPTIONS.length];
    lobbyPlayers.push({ id: `local_${Date.now()}`, name, emoji, isBot: false, isHost: false });
    inp.value = '';
    renderWaitingRoom('LOCAL', true);
  }

  async function onStartFromWaiting() {
    if (lobbyPlayers.length < CFG.MIN_PLAYERS) {
      toast(`Servono almeno ${CFG.MIN_PLAYERS} giocatori (o aggiungi un Bot)!`);
      return;
    }
    const isPass = $('room-share-box').classList.contains('hidden');
    const mode = isPass ? E.GAME_MODES.PASS_PHONE : E.GAME_MODES.ONLINE;
    const code = isPass ? 'LOCAL' : (window.PufferNet.getRoomCode() || 'ROOM');
    await launchMatch(mode, code, $('start-game-btn'));
  }

  // =========================================================================
  // GAMEPLAY LOOP (HOST / LOCAL AUTHORITATIVE, LAZY PACK LOADING)
  // =========================================================================
  async function launchMatch(mode, roomCode, triggerBtn = null) {
    if (isLaunching) return;
    isLaunching = true;
    const myGen = ++launchGeneration;
    $('lobby-error').textContent = '';

    const originalLabel = triggerBtn ? triggerBtn.textContent : '';
    if (triggerBtn) {
      triggerBtn.disabled = true;
      triggerBtn.textContent = '⏳ Carico pacchetti...';
    }

    try {
      const settings = readSettings();
      const neededIds = Loader.resolveRequestedPackIds(settings.selectedPacks);
      const anyUnloaded = neededIds.some(id => !Loader.isPackLoaded(id));

      await Loader.loadPacks(settings.selectedPacks, prog => {
        if (myGen !== launchGeneration) return;
        if (anyUnloaded && triggerBtn) {
          triggerBtn.textContent = `⏳ Pacchetti ${prog.done}/${prog.total}...`;
        }
      });

      // Abort cleanly if the user left / navigated home while packs were downloading
      if (myGen !== launchGeneration || lobbyPlayers.length < CFG.MIN_PLAYERS) {
        renderPackSelector();
        return;
      }

      renderPackSelector();

      clearLoops();
      lastAnswerBubbles.clear();
      lastHandledFeedbackAt = 0;
      lastRenderedRound = 0;
      lastRenderedCategoryId = null;
      wasMyTurnRendered = false;
      prewriteDraft = '';
      matchState = E.createMatchState({
        players: lobbyPlayers,
        settings: {
          ...settings,
          recentCategoryIds: loadRecentCategoryIds(),
          usedTopicFamilies: loadSessionTopicFamilies(),
        },
        roomCode,
        mode,
      });
      E.startCategoryRound(matchState, dbIndex, Date.now());
      saveRecentCategoryIds(matchState.recentCategoryIds);
      saveSessionTopicFamilies(matchState.usedTopicFamilies);
      showScreen('arena');
      renderArena();
      ensureTickLoop();
      scheduleBotIfActive();
      sendStateToGuests();
    } catch (err) {
      if (myGen !== launchGeneration) return;
      const msg = err?.message || 'Errore nel caricamento dei pacchetti.';
      $('lobby-error').textContent = msg;
      toast(msg);
    } finally {
      isLaunching = false;
      if (triggerBtn) {
        triggerBtn.disabled = false;
        triggerBtn.textContent = originalLabel;
      }
    }
  }

  function canIControlActive() {
    if (!matchState || matchState.phase !== E.MATCH_PHASES.PLAYING) return false;
    const active = E.getActivePlayer(matchState);
    if (!active || active.isBot) return false;
    if (matchState.mode === E.GAME_MODES.PASS_PHONE) return true;
    return active.id === myId;
  }

  function processTurnSubmission(actorId, rawText) {
    if (!matchState || matchState.phase !== E.MATCH_PHASES.PLAYING) return;
    const res = E.submitTurnAnswer(matchState, dbIndex, actorId, rawText, Date.now());
    if (!res.ok) {
      SFX.buzz();
      if (role === 'host') window.PufferNet.broadcast({ type: 'SFX', name: 'buzz' });
      const form = $('answer-form');
      form.classList.remove('shake');
      void form.offsetWidth;
      form.classList.add('shake');
      renderArena();
      sendStateToGuests();
      return;
    }
    SFX.pass(res.pill.tier);
    if (role === 'host') window.PufferNet.broadcast({ type: 'SFX', name: 'pass', tier: res.pill.tier });
    if (matchState.mode === E.GAME_MODES.PASS_PHONE || actorId === myId) {
      prewriteDraft = '';
      $('answer-input').value = '';
    }
    const keepKbFocus = document.activeElement === $('answer-input') || document.body.classList.contains('keyboard-open');
    renderArena();
    if (canIControlActive() || (keepKbFocus && matchState.mode !== E.GAME_MODES.PASS_PHONE)) {
      try { $('answer-input').focus({ preventScroll: true }); } catch { $('answer-input').focus(); }
    }
    scheduleBotIfActive();
    sendStateToGuests();
  }

  function onAnswerSubmit(e) {
    e.preventDefault();
    if (!matchState || matchState.phase !== E.MATCH_PHASES.PLAYING) return;
    const inp = $('answer-input');
    const txt = inp.value;
    if (!txt.trim()) return;
    if (!canIControlActive()) return;

    const active = E.getActivePlayer(matchState);
    if (role === 'guest') {
      window.PufferNet.sendToHost({ type: 'SUBMIT', text: txt });
      prewriteDraft = '';
      inp.value = '';
      try { inp.focus({ preventScroll: true }); } catch { inp.focus(); }
    } else {
      processTurnSubmission(active.id, txt);
    }
  }

  function onTypingInput() {
    const txt = $('answer-input').value;
    prewriteDraft = txt;
    if (!canIControlActive()) return;
    if (role === 'guest') {
      const now = Date.now();
      if (now - lastTypingSentAt >= CFG.TYPING_THROTTLE_MS) {
        lastTypingSentAt = now;
        window.PufferNet.sendToHost({ type: 'TYPING', text: txt });
      }
    } else if (matchState) {
      matchState.liveTyping = txt;
      renderLiveTyping();
      const now = Date.now();
      if (role === 'host' && now - lastTypingSentAt >= CFG.TYPING_THROTTLE_MS) {
        lastTypingSentAt = now;
        window.PufferNet.broadcast({ type: 'TYPING', text: txt });
      }
    }
  }

  function scheduleBotIfActive() {
    clearTimeout(botTimer);
    if (role === 'guest' || !matchState || matchState.phase !== E.MATCH_PHASES.PLAYING) return;
    const active = E.getActivePlayer(matchState);
    if (!active || !active.isBot) return;

    const ans = E.pickBotAnswer(dbIndex, matchState, active);
    if (!ans) return;
    const rem = Math.max(CFG.BOT_MIN_REMAINING_MS, matchState.fuseDeadlineMs - Date.now());
    const maxWait = Math.min(CFG.BOT_MAX_DELAY_MS, Math.max(CFG.BOT_MIN_DELAY_MS, rem - CFG.BOT_SAFETY_MARGIN_MS));
    const delay = CFG.BOT_MIN_DELAY_MS + Math.random() * Math.max(CFG.BOT_JITTER_FLOOR_MS, maxWait - CFG.BOT_MIN_DELAY_MS);

    let typed = 0;
    const step = Math.max(CFG.BOT_MIN_KEYSTROKE_MS, Math.floor((delay * CFG.BOT_TYPING_FRACTION) / Math.max(1, ans.length)));
    const typeBot = () => {
      if (!matchState || matchState.phase !== E.MATCH_PHASES.PLAYING) return;
      const cur = E.getActivePlayer(matchState);
      if (!cur || cur.id !== active.id) return;
      typed += 1;
      matchState.liveTyping = ans.slice(0, typed);
      renderLiveTyping();
      if (role === 'host') window.PufferNet.broadcast({ type: 'TYPING', text: matchState.liveTyping });
      if (typed < ans.length) {
        botTimer = setTimeout(typeBot, step);
      } else {
        botTimer = setTimeout(() => processTurnSubmission(active.id, ans), CFG.BOT_SUBMIT_DELAY_MS);
      }
    };
    botTimer = setTimeout(typeBot, CFG.BOT_INITIAL_THINK_MS);
  }

  function ensureTickLoop() {
    if (tickTimer) return;
    tickTimer = setInterval(() => {
      if (!matchState || matchState.phase !== E.MATCH_PHASES.PLAYING) return;
      const now = nowAuthoritative();
      const remaining = Math.max(0, matchState.fuseDeadlineMs - now);
      const total = Math.max(CFG.FUSE_MIN_MS, matchState.fuseTotalMs || CFG.FUSE_MIN_MS);
      const urgency = Math.min(1, Math.max(0, 1 - (remaining / total)));

      updatePufferVisual(urgency);

      const beatGap = Math.max(CFG.BEAT_MIN_GAP_MS, CFG.BEAT_BASE_GAP_MS - urgency * CFG.BEAT_URGENCY_RANGE_MS);
      if (now - lastBeatAt >= beatGap) {
        lastBeatAt = now;
        SFX.tick(urgency);
      }

      if (role !== 'guest' && remaining <= 0) {
        triggerExplosion();
      }
    }, CFG.TICK_INTERVAL_MS);
  }

  function triggerExplosion() {
    clearTimeout(botTimer);
    const activeBefore = E.getActivePlayer(matchState);
    const out = E.handleFuseExplosion(matchState, Date.now());
    if (!out.ok) return;
    SFX.boom();
    if (role === 'host') window.PufferNet.broadcast({ type: 'SFX', name: 'boom' });

    const reef = $('reef-arena');
    reef.classList.remove('boom-shake');
    void reef.offsetWidth;
    reef.classList.add('boom-shake');
    $('boom-flash').classList.remove('hidden');

    const pos = (activeBefore && seatCoordsMap.get(activeBefore.id)) || { x: 50, y: 50 };
    spawnBurstParticles(pos.x, pos.y, 'BOOM');
    spawnPassRipple(pos.x, pos.y, '#ff5c8a');

    renderArena();
    sendStateToGuests();

    if (out.finished) {
      SFX.win();
      if (role === 'host') window.PufferNet.broadcast({ type: 'SFX', name: 'win' });
      boomTimer = setTimeout(() => renderResults(), CFG.RESULTS_DELAY_MS);
    } else {
      boomTimer = setTimeout(() => {
        $('boom-flash').classList.add('hidden');
        lastAnswerBubbles.clear();
        E.startCategoryRound(matchState, dbIndex, Date.now());
        saveRecentCategoryIds(matchState.recentCategoryIds);
        saveSessionTopicFamilies(matchState.usedTopicFamilies);
        renderArena();
        if (canIControlActive()) $('answer-input').focus();
        scheduleBotIfActive();
        sendStateToGuests();
      }, CFG.BOOM_PAUSE_MS);
    }
  }

  // =========================================================================
  // RENDERING CIRCULAR REEF ARENA & PODIUM
  // =========================================================================
  function updatePufferVisual(urgency) {
    const svg = $('puffer-svg');
    const body = $('puffer-body');
    const sweat = $('puffer-sweat');
    const scale = CFG.PUFFER_MIN_SCALE + urgency * CFG.PUFFER_SCALE_GROWTH;
    svg.style.transform = `scale(${scale.toFixed(3)})`;
    const r = 255;
    const g = Math.round(212 - urgency * 150);
    const b = Math.round(59 - urgency * 24);
    body.setAttribute('fill', `rgb(${r},${g},${b})`);
    sweat.setAttribute('opacity', urgency > CFG.URGENCY_SWEAT_THRESHOLD ? '1' : '0');
    svg.classList.toggle('danger-pulse', urgency > CFG.URGENCY_DANGER_THRESHOLD);
    const kbFill = $('kb-fuse-fill');
    const kbPill = $('kb-puffer-pill');
    if (kbFill) {
      kbFill.style.width = `${Math.round(urgency * 100)}%`;
      kbFill.style.background = `rgb(${r},${g},${b})`;
    }
    if (kbPill) {
      kbPill.classList.toggle('danger', urgency > CFG.URGENCY_DANGER_THRESHOLD);
    }
  }

  function renderKbLiveTyping(active) {
    const whoEl = $('kb-active-who');
    const txtEl = $('kb-active-text');
    if (!whoEl || !txtEl || !matchState) return;
    if (matchState.phase === E.MATCH_PHASES.BOOM) {
      whoEl.textContent = '💥 BOOM!';
      txtEl.textContent = matchState.lastBoom?.eliminated
        ? `${matchState.lastBoom.playerName} eliminato!`
        : `${matchState.lastBoom?.playerName || ''} -1 ❤️`;
      txtEl.className = 'kb-active-text boom';
      return;
    }
    if (!active) return;
    const isMe = active.id === myId;
    whoEl.textContent = isMe ? `${active.emoji} TU (${active.points} pt)` : `${active.emoji} ${active.name} (${active.points} pt)`;
    const live = matchState.liveTyping || '';
    if (live) {
      txtEl.textContent = live;
      txtEl.className = 'kb-active-text typing';
    } else {
      const memBubble = lastAnswerBubbles.get(active.id);
      if (memBubble && memBubble.until > Date.now()) {
        txtEl.textContent = memBubble.text;
        txtEl.className = `kb-active-text tier-${memBubble.tier}`;
      } else {
        const fb = matchState.lastFeedback;
        if (fb && fb.type === 'ACCEPTED') {
          txtEl.textContent = `Ultimo: ${fb.playerName} → ${fb.canonical} (+${fb.points})`;
          txtEl.className = `kb-active-text tier-${fb.tier}`;
        } else {
          txtEl.textContent = isMe ? 'Tocca a te! Scrivi...' : 'Sta pensando...';
          txtEl.className = 'kb-active-text idle';
        }
      }
    }
  }

  function renderKbLiveStrip(active) {
    renderKbLiveTyping(active);
    const row = $('kb-players-row');
    if (!row || !matchState) return;
    const heartGoal = CFG.HEART_BONUS_THRESHOLD_POINTS;
    row.innerHTML = '';
    for (const p of matchState.players) {
      const isActive = active && active.id === p.id && matchState.phase === E.MATCH_PHASES.PLAYING;
      const heartProg = Math.max(0, Math.min(heartGoal, p.heartProgress || 0));
      const heartPct = heartGoal > 0 ? Math.round((heartProg / heartGoal) * 100) : 0;
      const chip = document.createElement('div');
      chip.className = 'kb-player-chip' + (isActive ? ' active' : '') + (!p.alive ? ' eliminated' : '') + (p.id === myId ? ' is-me' : '');
      chip.innerHTML = `
        <div class="kb-chip-top">${escapeHtml(p.emoji)} <span class="kb-chip-name">${escapeHtml(p.name)}</span></div>
        <div class="kb-chip-stats">❤️${p.hearts} • ${p.points}pt</div>
        <div class="seat-heart-bar kb-heart-bar"><div class="seat-heart-bar-fill" style="width:${heartPct}%"></div></div>
      `;
      row.appendChild(chip);
    }
  }

  let baseViewportHeight = window.innerHeight || 0;
  function syncKeyboardViewport() {
    const arenaOpen = $('arena-screen') && !$('arena-screen').classList.contains('hidden');
    const vv = window.visualViewport;
    const vw = vv ? vv.width : window.innerWidth;
    const vh = vv ? vv.height : window.innerHeight;
    const vTop = vv ? vv.offsetTop : 0;
    if (vh > baseViewportHeight) baseViewportHeight = vh;
    const isNarrow = vw <= 600;
    const inpFocused = document.activeElement === $('answer-input');
    const shrunk = baseViewportHeight > 0 && (baseViewportHeight - vh) >= 120;
    const compactHeight = isNarrow && vh <= 520;
    const kbOpen = Boolean(arenaOpen && isNarrow && ((inpFocused && shrunk) || compactHeight));
    document.documentElement.style.setProperty('--vv-height', `${Math.round(vh)}px`);
    document.documentElement.style.setProperty('--vv-top', `${Math.round(vTop)}px`);
    document.body.classList.toggle('keyboard-open', kbOpen);
    if (kbOpen && window.scrollY > 0) window.scrollTo(0, 0);
  }

  function renderLiveTyping() {
    if (!matchState) return;
    const active = E.getActivePlayer(matchState);
    if (!active) return;
    renderKbLiveTyping(active);
    const bubble = $(`bubble-${active.id}`);
    if (!bubble) return;
    const txt = matchState.liveTyping || '';
    if (txt) {
      bubble.textContent = txt;
      bubble.className = 'seat-bubble visible typing';
    } else {
      const memBubble = lastAnswerBubbles.get(active.id);
      if (memBubble && memBubble.until > Date.now()) {
        bubble.textContent = memBubble.text;
        bubble.className = `seat-bubble visible tier-${memBubble.tier}`;
      } else {
        bubble.textContent = '';
        bubble.className = 'seat-bubble';
      }
    }
  }

  function positionPufferToward(activeId) {
    const actor = $('puffer-actor');
    const flip = $('puffer-flip');
    const pos = activeId ? seatCoordsMap.get(activeId) : null;
    if (!pos) {
      actor.style.left = '50%';
      actor.style.top = '52%';
      flip.classList.remove('facing-left');
      return;
    }
    const tx = 50 + (pos.x - 50) * 0.18;
    const ty = 48.5 + (pos.y - 48.5) * 0.18;
    actor.style.left = `${tx.toFixed(1)}%`;
    actor.style.top = `${ty.toFixed(1)}%`;
    flip.classList.toggle('facing-left', pos.x > 52);
  }

  function renderPlayersRing(active) {
    const ring = $('players-ring');
    ring.innerHTML = '';
    seatCoordsMap.clear();
    const players = matchState.players;
    const count = players.length;

    let anchorIdx = players.findIndex(p => p.id === myId);
    if (anchorIdx === -1) anchorIdx = 0;

    const rx = count <= 2 ? 32 : 36.5;
    const ry = count <= 2 ? 31 : 33.5;
    const cx = 50;
    const cy = 48.5;
    const now = Date.now();

    for (let i = 0; i < count; i++) {
      const pIdx = (anchorIdx + i) % count;
      const p = players[pIdx];
      const angle = (Math.PI / 2) + (i * (Math.PI * 2 / count));
      const x = cx + Math.cos(angle) * rx;
      const y = cy + Math.sin(angle) * ry;
      seatCoordsMap.set(p.id, { x, y });

      const isActive = active && active.id === p.id && matchState.phase === E.MATCH_PHASES.PLAYING;
      const seat = document.createElement('div');
      seat.className = 'reef-seat' + (isActive ? ' active-turn' : '') + (!p.alive ? ' eliminated' : '');
      seat.style.left = `${x.toFixed(2)}%`;
      seat.style.top = `${y.toFixed(2)}%`;

      let bubbleText = '';
      let bubbleCls = 'seat-bubble';
      if (isActive && matchState.liveTyping) {
        bubbleText = matchState.liveTyping;
        bubbleCls = 'seat-bubble visible typing';
      } else {
        const memB = lastAnswerBubbles.get(p.id);
        if (memB && memB.until > now) {
          bubbleText = memB.text;
          bubbleCls = `seat-bubble visible tier-${memB.tier}`;
        }
      }

      const delay = (i * 0.37).toFixed(2);
      const heartGoal = CFG.HEART_BONUS_THRESHOLD_POINTS;
      const heartProg = Math.max(0, Math.min(heartGoal, p.heartProgress || 0));
      const heartPct = heartGoal > 0 ? Math.round((heartProg / heartGoal) * 100) : 0;
      seat.innerHTML = `
        <div class="${bubbleCls}" id="bubble-${escapeHtml(p.id)}">${escapeHtml(bubbleText)}</div>
        <div class="seat-sprite" style="animation-delay:${delay}s;">${escapeHtml(p.emoji)}</div>
        ${getPedestalSvg(isActive, !p.alive)}
        <div class="seat-label">
          <div class="seat-name${p.id === myId ? ' is-me' : ''}">${escapeHtml(p.name)}${p.isBot ? ' 🤖' : ''}</div>
          <div class="seat-hearts">${renderHearts(p.hearts, p.maxHearts)}</div>
          <div class="seat-pts">${p.points} pt</div>
          <div class="seat-heart-bar" title="Prossimo cuore: ${heartProg}/${heartGoal} pt">
            <div class="seat-heart-bar-fill" style="width:${heartPct}%"></div>
          </div>
        </div>
      `;
      ring.appendChild(seat);
    }
  }

  function renderArena() {
    if (!matchState) return;
    showScreen('arena');
    $('cat-meta').textContent = `CATEGORIA ${matchState.round} • ${matchState.categoryGroup}`;
    $('cat-prompt').textContent = `${matchState.categoryIcon} ${matchState.categoryPrompt}`;

    const active = E.getActivePlayer(matchState);
    const isMyTurn = canIControlActive();
    const myPlayer = matchState.players.find(p => p.id === myId);
    const canPrewrite = matchState.phase === E.MATCH_PHASES.PLAYING &&
      matchState.mode !== E.GAME_MODES.PASS_PHONE &&
      Boolean(myPlayer && myPlayer.alive);
    const keepInputEnabled = matchState.mode !== E.GAME_MODES.PASS_PHONE &&
      Boolean(myPlayer && myPlayer.alive) &&
      (matchState.phase === E.MATCH_PHASES.PLAYING || matchState.phase === E.MATCH_PHASES.BOOM);
    const inp = $('answer-input');
    const sub = $('answer-submit-btn');

    if (matchState.round !== lastRenderedRound || matchState.categoryId !== lastRenderedCategoryId) {
      lastRenderedRound = matchState.round;
      lastRenderedCategoryId = matchState.categoryId;
      prewriteDraft = '';
      inp.value = '';
      const banner = document.querySelector('.category-banner');
      if (banner) {
        banner.classList.remove('banner-pop');
        void banner.offsetWidth;
        banner.classList.add('banner-pop');
      }
    } else if (canPrewrite && !inp.value && prewriteDraft) {
      inp.value = prewriteDraft;
    }

    const ti = $('turn-indicator');
    if (matchState.phase === E.MATCH_PHASES.BOOM) {
      ti.textContent = matchState.lastBoom?.eliminated
        ? `💥 ${matchState.lastBoom.playerName} ELIMINATO!`
        : `💥 ${matchState.lastBoom?.playerName} perde 1 cuore!`;
      ti.className = 'turn-indicator is-me';
      $('boom-flash').classList.remove('hidden');
    } else if (active) {
      $('boom-flash').classList.add('hidden');
      if (matchState.mode === E.GAME_MODES.PASS_PHONE) {
        ti.textContent = `PASSA IL TELEFONO A: ${active.emoji} ${active.name}!`;
        ti.className = 'turn-indicator is-me';
      } else if (isMyTurn) {
        ti.textContent = inp.value.trim() ? '🔥 TOCCA A TE! PREMI INVIO!' : '🔥 TOCCA A TE! SCRIVI!';
        ti.className = 'turn-indicator is-me';
      } else {
        ti.textContent = `Turno di ${active.emoji} ${active.name}...`;
        ti.className = 'turn-indicator';
      }
    }

    inp.disabled = !isMyTurn && !keepInputEnabled;
    sub.disabled = !isMyTurn;
    if (isMyTurn) {
      inp.placeholder = 'Scrivi una risposta...';
    } else if (canPrewrite) {
      inp.placeholder = 'Scrivi in anticipo...';
    } else if (matchState.phase === E.MATCH_PHASES.BOOM) {
      inp.placeholder = 'Attendi il prossimo round...';
    } else {
      inp.placeholder = 'Sei stato eliminato';
    }

    const isMyActiveTurn = isMyTurn && matchState.phase === E.MATCH_PHASES.PLAYING;
    document.body.classList.toggle('my-turn', isMyActiveTurn);

    if (isMyActiveTurn && !wasMyTurnRendered) {
      SFX.myTurn();
      if (!inp.value && prewriteDraft) inp.value = prewriteDraft;
      try {
        inp.focus({ preventScroll: true });
      } catch {
        inp.focus();
      }
      if (inp.value) {
        try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch {}
      }
      if (window.scrollY > 0) window.scrollTo(0, 0);
      if (inp.value.trim()) onTypingInput();
    }
    wasMyTurnRendered = isMyActiveTurn;

    renderPlayersRing(active);
    renderKbLiveStrip(active);
    positionPufferToward(active ? active.id : null);
    triggerAcceptedFx(matchState.lastFeedback);
    triggerRejectedFx(matchState.lastFeedback);
    syncKeyboardViewport();

    const fb = $('feedback-line');
    if (matchState.lastFeedback) {
      const f = matchState.lastFeedback;
      if (f.type === 'ACCEPTED') {
        fb.className = 'feedback-line ok';
        const lbl = CFG.RARITY_LABELS[f.tier];
        fb.textContent = `✅ ${f.canonical} (${lbl} +${f.points})${f.fuzzy ? ' ~typo ok' : ''}${f.extraHeart ? ` • +${f.extraHeartsEarned || 1} ❤️` : ''}`;
      } else if (f.type === 'DUPLICATE' || f.type === 'INVALID' || f.type === 'EMPTY' || f.type === 'BOOM') {
        fb.className = 'feedback-line err';
        fb.textContent = `❌ ${f.text}`;
      } else {
        fb.className = 'feedback-line';
        fb.textContent = f.text || '';
      }
    } else {
      fb.textContent = '';
    }

    $('used-count').textContent = matchState.usedAnswers.length;
    const pills = $('used-pills');
    pills.innerHTML = '';
    for (const a of matchState.usedAnswers) {
      const sp = document.createElement('span');
      sp.className = `rarity-pill tier-${a.tier}`;
      sp.textContent = `${a.canonical} • ${CFG.RARITY_LABELS[a.tier]} +${a.points}`;
      pills.appendChild(sp);
    }
  }

  function renderResults() {
    clearLoops();
    if (!matchState) return;
    document.body.classList.remove('keyboard-open', 'my-turn');
    showScreen('results');
    const standings = E.getStandings(matchState);
    const winner = standings[0];
    $('winner-headline').textContent = `🎉 VINCE ${winner.emoji} ${winner.name.toUpperCase()}!`;

    const rc = $('rarest-card');
    if (matchState.rarestAnswer) {
      const ra = matchState.rarestAnswer;
      rc.className = `rarest-card tier-${ra.tier}`;
      rc.innerHTML = `💎 RISPOSTA PIÙ RARA: <b>${escapeHtml(ra.canonical)}</b> (${escapeHtml(CFG.RARITY_LABELS[ra.tier])} +${ra.points}) — <i>${escapeHtml(ra.playerName)}</i>`;
    } else {
      rc.className = 'rarest-card hidden';
    }

    const tbody = $('results-tbody');
    tbody.innerHTML = '';
    standings.forEach((p, idx) => {
      const tr = document.createElement('tr');
      if (idx === 0) tr.className = 'first';
      tr.innerHTML = `<td>${idx + 1}</td><td>${escapeHtml(p.emoji)} ${escapeHtml(p.name)}</td><td>${p.points} pt</td><td>${renderHearts(p.hearts, p.maxHearts)}</td><td>${p.answersCount}</td>`;
      tbody.appendChild(tr);
    });

    $('play-again-btn').classList.toggle('hidden', role === 'guest');
  }

  // =========================================================================
  // INIT
  // =========================================================================
  function init() {
    spawnBubbles();
    loadSavedPackSelection();
    renderPackSelector();

    const savedNick = loadPref('pescepalla_nick', '');
    if (savedNick) $('nick-input').value = savedNick;
    myAvatar = loadPref('pescepalla_avatar', CFG.AVATAR_OPTIONS[0]);

    const ag = $('avatar-grid');
    CFG.AVATAR_OPTIONS.forEach(em => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'avatar-btn' + (em === myAvatar ? ' active' : '');
      b.textContent = em;
      b.onclick = () => {
        myAvatar = em;
        ag.querySelectorAll('.avatar-btn').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
      };
      ag.appendChild(b);
    });

    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam) {
      $('join-code-input').value = roomParam.toUpperCase().slice(0, CFG.ROOM_CODE_LEN);
      toast(`Codice stanza ${roomParam.toUpperCase()} precompilato! Premi ENTRA.`);
    }

    $('brand-home').onclick = goHome;
    $('leave-btn').onclick = goHome;
    $('back-lobby-btn').onclick = goHome;
    $('sound-btn').onclick = () => {
      sfxOn = !sfxOn;
      $('sound-btn').textContent = sfxOn ? '🔊 Audio' : '🔇 Muto';
    };

    $('packs-select-all-btn').onclick = selectAllPacks;
    $('open-catalog-btn').onclick = openCatalogModal;
    $('close-catalog-btn').onclick = closeCatalogModal;
    $('catalog-modal').addEventListener('click', e => {
      if (e.target === $('catalog-modal')) closeCatalogModal();
    });
    $('catalog-search').addEventListener('input', renderCatalogModal);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !$('catalog-modal').classList.contains('hidden')) {
        closeCatalogModal();
      }
    });

    $('create-room-btn').onclick = onCreateOnlineRoom;
    $('join-room-btn').onclick = onJoinOnlineRoom;
    $('play-bots-btn').onclick = onPlayBots;
    $('pass-phone-btn').onclick = onPassPhoneLobby;
    $('add-bot-btn').onclick = addBotToWaiting;
    $('add-local-player-btn').onclick = addLocalPlayer;
    $('start-game-btn').onclick = onStartFromWaiting;
    $('play-again-btn').onclick = () => {
      if (role === 'guest') return;
      launchMatch(matchState.mode, matchState.roomCode, $('play-again-btn'));
    };

    $('copy-link-btn').onclick = async () => {
      const url = getInviteUrl(window.PufferNet.getRoomCode() || '');
      if (navigator.share) {
        try { await navigator.share({ title: 'Pesce Palla Party 🐡', text: 'Entra nella mia stanza!', url }); return; } catch {}
      }
      try {
        await navigator.clipboard.writeText(url);
        toast('Link invito copiato! Incollalo su WhatsApp/Discord.');
      } catch {
        toast('Codice stanza: ' + window.PufferNet.getRoomCode());
      }
    };

    $('answer-form').addEventListener('submit', onAnswerSubmit);
    // Keep soft keyboard open when tapping INVIA on mobile (prevent button from stealing input focus)
    $('answer-submit-btn').addEventListener('pointerdown', e => {
      e.preventDefault();
    });
    $('answer-submit-btn').addEventListener('mousedown', e => {
      e.preventDefault();
    });
    $('answer-input').addEventListener('input', onTypingInput);
    $('answer-input').addEventListener('focusin', () => setTimeout(syncKeyboardViewport, 120));
    $('answer-input').addEventListener('focusout', () => setTimeout(syncKeyboardViewport, 180));
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', syncKeyboardViewport);
      window.visualViewport.addEventListener('scroll', syncKeyboardViewport);
    }
    window.addEventListener('resize', syncKeyboardViewport);
  }

  init();
})();
