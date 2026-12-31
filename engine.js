// PESCE PALLA PARTY — Motore di gioco puro (Zero magic numbers, 0ms validazione locale)
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PufferEngine = factory();
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const RARITY_TIERS = Object.freeze({
    COMUNE: 'COMUNE',
    NON_COMUNE: 'NON_COMUNE',
    RARO: 'RARO',
    LEGGENDARIO: 'LEGGENDARIO',
  });

  const GAME_MODES = Object.freeze({
    ONLINE: 'ONLINE',
    BOTS: 'BOTS',
    PASS_PHONE: 'PASS_PHONE',
  });

  const CATEGORY_GROUPS = Object.freeze({
    ALL: 'TUTTE',
    LUOGHI: 'LUOGHI',
    PERSONE: 'PERSONE',
    PERSONAGGI: 'PERSONAGGI',
    CULTURA: 'CULTURA',
  });

  const MATCH_PHASES = Object.freeze({
    LOBBY: 'LOBBY',
    PLAYING: 'PLAYING',
    BOOM: 'BOOM',
    FINISHED: 'FINISHED',
  });

  const GAME_CONFIG = Object.freeze({
    MIN_PLAYERS: 2,
    MAX_PLAYERS: 10,
    DEFAULT_HEARTS: 3,
    ALLOWED_HEARTS: Object.freeze([2, 3, 4, 5]),
    DEFAULT_SAFETY_BUFFER_MS: 8000,
    ALLOWED_BUFFERS_SEC: Object.freeze([6, 8, 10]),
    FUSE_MIN_MS: 12000,
    FUSE_MAX_MS: 28000,
    BOOM_PAUSE_MS: 2600,
    SURVIVOR_BONUS_POINTS: 150,
    HOST_OVERRIDE_TIER: RARITY_TIERS.RARO,
    ROOM_CODE_LEN: 4,
    ROOM_CODE_ALPHABET: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
    PEER_PREFIX: 'pescepalla-it-',
    TYPING_THROTTLE_MS: 120,
    MAX_NICKNAME_LEN: 16,
    MIN_FUZZY_LEN_1: 5,
    MIN_FUZZY_LEN_2: 9,
    FUZZY_DIST_1: 1,
    FUZZY_DIST_2: 2,
    FUZZY_POOL_LIMIT: 2500,
    BOT_SAMPLE_CAP_PER_TIER: 120,
    BOT_MIN_DELAY_MS: 1400,
    BOT_MAX_DELAY_MS: 4400,
    BOT_ROSTER: Object.freeze([
      Object.freeze({ name: 'MarioBot', emoji: '🍕', tierWeights: Object.freeze([45, 32, 17, 6]) }),
      Object.freeze({ name: 'NonnaTurbo', emoji: '👵', tierWeights: Object.freeze([30, 35, 25, 10]) }),
      Object.freeze({ name: 'GigiPanic', emoji: '😱', tierWeights: Object.freeze([60, 26, 11, 3]) }),
      Object.freeze({ name: 'DanteCPU', emoji: '📚', tierWeights: Object.freeze([18, 30, 32, 20]) }),
    ]),
    AVATAR_OPTIONS: Object.freeze(['🐡', '🐙', '🦈', '🦀', '🐢', '🐬', '🍕', '🛵', '🎭', '👑', '🔥', '😎']),
    RARITY_POINTS: Object.freeze({
      COMUNE: 10,
      NON_COMUNE: 25,
      RARO: 50,
      LEGGENDARIO: 100,
    }),
    RARITY_RANK: Object.freeze({
      COMUNE: 1,
      NON_COMUNE: 2,
      RARO: 3,
      LEGGENDARIO: 4,
    }),
    RARITY_LABELS: Object.freeze({
      COMUNE: 'Comune',
      NON_COMUNE: 'Non Comune',
      RARO: 'Raro',
      LEGGENDARIO: 'Leggendario',
    }),
    GROUP_LABELS: Object.freeze({
      TUTTE: 'Tutte le categorie',
      LUOGHI: 'Luoghi (Città, Stati, Monumenti)',
      PERSONE: 'Persone Famose',
      PERSONAGGI: 'Personaggi (Anime, Disney, Videogiochi, Film)',
      CULTURA: 'Cultura Italiana & Classici',
    }),
    TIER_KEY_MAP: Object.freeze({
      comune: RARITY_TIERS.COMUNE,
      nonComune: RARITY_TIERS.NON_COMUNE,
      raro: RARITY_TIERS.RARO,
      leggendario: RARITY_TIERS.LEGGENDARIO,
    }),
  });

  const ITALIAN_ARTICLES = Object.freeze([
    'il ', 'lo ', 'la ', 'i ', 'gli ', 'le ', 'un ', 'uno ', 'una ', 'l ', 'del ', 'dello ', 'della ',
  ]);

  function normalizeItalian(raw) {
    if (typeof raw !== 'string') return '';
    let s = raw.trim().toLowerCase();
    // Decompose accents -> ASCII
    s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    // Replace apostrophes/hyphens/punctuation with spaces
    s = s.replace(/['’‘`"“”\-–—_./(),:;!?]+/g, ' ');
    // Collapse multiple spaces
    s = s.replace(/\s+/g, ' ').trim();
    // Strip leading Italian article once (only if remaining >= 2 chars)
    for (const art of ITALIAN_ARTICLES) {
      if (s.startsWith(art) && s.length - art.length >= 2) {
        s = s.slice(art.length).trim();
        break;
      }
    }
    return s;
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    const m = a.length;
    const n = b.length;
    if (m === 0) return n;
    if (n === 0) return m;
    if (Math.abs(m - n) > 2) return 99;
    let prev = new Array(n + 1);
    let curr = new Array(n + 1);
    for (let j = 0; j <= n; j++) prev[j] = j;
    for (let i = 1; i <= m; i++) {
      curr[0] = i;
      let minRow = curr[0];
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
        if (curr[j] < minRow) minRow = curr[j];
      }
      if (minRow > 2) return 99;
      const tmp = prev;
      prev = curr;
      curr = tmp;
    }
    return prev[n];
  }

  function maxAllowedTypos(len) {
    if (len >= GAME_CONFIG.MIN_FUZZY_LEN_2) return GAME_CONFIG.FUZZY_DIST_2;
    if (len >= GAME_CONFIG.MIN_FUZZY_LEN_1) return GAME_CONFIG.FUZZY_DIST_1;
    return 0;
  }

  function collectCategories(sources) {
    const out = [];
    for (const src of sources) {
      if (Array.isArray(src)) {
        for (const cat of src) out.push(cat);
      }
    }
    return out;
  }

  function buildCategoryIndex(categories, compactPacks = null) {
    const indexById = new Map();
    const list = [];
    const seenById = new Map();
    let totalCanonical = 0;
    let totalAliases = 0;

    function ingestLine(rawItem, tierEnum, exactMap, byTier, seenCanonicalNorm, searchTerms, fuzzyTerms, addToFuzzy) {
      if (typeof rawItem !== 'string' || !rawItem.trim()) return false;
      const parts = rawItem.split('|');
      const canonical = parts[0].trim();
      const canonicalNorm = normalizeItalian(canonical);
      if (!canonicalNorm || seenCanonicalNorm.has(canonicalNorm)) return false;
      seenCanonicalNorm.add(canonicalNorm);

      const entry = {
        canonical,
        canonicalNorm,
        tier: tierEnum,
        points: GAME_CONFIG.RARITY_POINTS[tierEnum],
      };
      byTier[tierEnum].push(entry);
      totalCanonical += 1;

      for (let i = 0; i < parts.length; i++) {
        const rawPart = parts[i].trim();
        if (!rawPart) continue;
        const norm = normalizeItalian(rawPart);
        if (!norm) continue;
        if (!exactMap.has(norm)) {
          exactMap.set(norm, entry);
          const pair = { norm, entry };
          searchTerms.push(pair);
          if (addToFuzzy && fuzzyTerms.length < GAME_CONFIG.FUZZY_POOL_LIMIT) {
            fuzzyTerms.push(pair);
          }
          if (i > 0) totalAliases += 1;
        }
      }
      return true;
    }

    for (const cat of categories) {
      const exactMap = new Map(); // norm -> entry
      const byTier = {
        [RARITY_TIERS.COMUNE]: [],
        [RARITY_TIERS.NON_COMUNE]: [],
        [RARITY_TIERS.RARO]: [],
        [RARITY_TIERS.LEGGENDARIO]: [],
      };
      const seenCanonicalNorm = new Set();
      const searchTerms = []; // { norm, entry }
      const fuzzyTerms = []; // bounded high-signal terms for fast typo tolerance

      // 1) Ingest curated tier arrays (always included in fuzzyTerms up to limit)
      for (const [rawKey, tierEnum] of Object.entries(GAME_CONFIG.TIER_KEY_MAP)) {
        const items = (cat.tiers && Array.isArray(cat.tiers[rawKey])) ? cat.tiers[rawKey] : [];
        for (const rawItem of items) {
          ingestLine(rawItem, tierEnum, exactMap, byTier, seenCanonicalNorm, searchTerms, fuzzyTerms, true);
        }
      }

      // 2) Ingest compact newline-delimited external packs (e.g., GeoNames cities)
      const packObj = (compactPacks && cat.compactPackKey) ? compactPacks[cat.compactPackKey] : null;
      if (packObj) {
        for (const [rawKey, tierEnum] of Object.entries(GAME_CONFIG.TIER_KEY_MAP)) {
          const blob = packObj[rawKey];
          if (typeof blob !== 'string' || !blob) continue;
          const allowFuzzy = (tierEnum === RARITY_TIERS.COMUNE || tierEnum === RARITY_TIERS.NON_COMUNE);
          const lines = blob.split('\n');
          for (let i = 0; i < lines.length; i++) {
            ingestLine(lines[i], tierEnum, exactMap, byTier, seenCanonicalNorm, searchTerms, fuzzyTerms, allowFuzzy);
          }
        }
      }

      const built = {
        id: cat.id,
        group: cat.group,
        prompt: cat.prompt,
        icon: cat.icon || '🐡',
        exactMap,
        byTier,
        searchTerms,
        fuzzyTerms,
        canonicalCount: seenCanonicalNorm.size,
      };
      indexById.set(cat.id, built);
      seenById.set(cat.id, seenCanonicalNorm);
      list.push(built);
    }

    // Second pass: inherit non-excluded entries & aliases from linked categories
    for (const cat of categories) {
      if (!Array.isArray(cat.inheritFrom) || cat.inheritFrom.length === 0) continue;
      const target = indexById.get(cat.id);
      const targetSeen = seenById.get(cat.id);
      if (!target || !targetSeen) continue;

      for (const rule of cat.inheritFrom) {
        const src = indexById.get(rule && rule.id);
        if (!src) continue;
        const excluded = new Set((rule.exclude || []).map(normalizeItalian).filter(Boolean));
        const inheritedCanonicals = new Map(); // canonicalNorm -> entry

        for (const tierEnum of Object.values(RARITY_TIERS)) {
          for (const entry of src.byTier[tierEnum]) {
            if (excluded.has(entry.canonicalNorm) || targetSeen.has(entry.canonicalNorm)) continue;
            targetSeen.add(entry.canonicalNorm);
            target.byTier[tierEnum].push(entry);
            inheritedCanonicals.set(entry.canonicalNorm, entry);
          }
        }

        for (const term of src.searchTerms) {
          const entry = inheritedCanonicals.get(term.entry.canonicalNorm);
          if (!entry) continue;
          if (!target.exactMap.has(term.norm)) {
            target.exactMap.set(term.norm, entry);
            target.searchTerms.push({ norm: term.norm, entry });
            if (target.fuzzyTerms.length < GAME_CONFIG.FUZZY_POOL_LIMIT) {
              target.fuzzyTerms.push({ norm: term.norm, entry });
            }
          }
        }

        target.canonicalCount = targetSeen.size;
      }
    }

    return { indexById, list, totalCanonical, totalAliases };
  }

  function validateAnswer(categoryIndexObj, usedCanonicalNorms, rawInput) {
    const norm = normalizeItalian(rawInput);
    if (!norm || norm.length < 1) {
      return { ok: false, reason: 'EMPTY' };
    }
    const used = usedCanonicalNorms instanceof Set ? usedCanonicalNorms : new Set(usedCanonicalNorms || []);

    // 1. Exact normalized match (canonical or alias)
    let hit = categoryIndexObj.exactMap.get(norm) || null;
    let fuzzy = false;

    // 2. Fuzzy Levenshtein fallback (when no exact match)
    if (!hit) {
      const maxDist = maxAllowedTypos(norm.length);
      if (maxDist > 0) {
        let bestDist = maxDist + 1;
        let bestEntry = null;
        const fuzzyPool = categoryIndexObj.fuzzyTerms || categoryIndexObj.searchTerms;
        for (const item of fuzzyPool) {
          if (Math.abs(item.norm.length - norm.length) > maxDist) continue;
          const d = levenshtein(norm, item.norm);
          if (d <= maxDist && d < bestDist) {
            bestDist = d;
            bestEntry = item.entry;
            if (d === 1 && maxDist === 1) break;
          }
        }
        if (bestEntry) {
          hit = bestEntry;
          fuzzy = true;
        }
      }
    }

    if (!hit) {
      return { ok: false, reason: 'INVALID', normalized: norm };
    }
    if (used.has(hit.canonicalNorm)) {
      return { ok: false, reason: 'DUPLICATE', canonical: hit.canonical, tier: hit.tier };
    }
    return {
      ok: true,
      canonical: hit.canonical,
      canonicalNorm: hit.canonicalNorm,
      tier: hit.tier,
      points: hit.points,
      fuzzy,
    };
  }

  function rollHiddenFuseMs(rng = Math.random) {
    const span = GAME_CONFIG.FUSE_MAX_MS - GAME_CONFIG.FUSE_MIN_MS;
    return Math.round(GAME_CONFIG.FUSE_MIN_MS + rng() * span);
  }

  function computeNextDeadline(nowMs, currentDeadlineMs, minBufferMs = GAME_CONFIG.DEFAULT_SAFETY_BUFFER_MS) {
    const remaining = currentDeadlineMs - nowMs;
    if (remaining < minBufferMs) {
      return nowMs + minBufferMs;
    }
    return currentDeadlineMs;
  }

  function generateRoomCode(rng = Math.random) {
    let code = '';
    const alpha = GAME_CONFIG.ROOM_CODE_ALPHABET;
    for (let i = 0; i < GAME_CONFIG.ROOM_CODE_LEN; i++) {
      code += alpha[Math.floor(rng() * alpha.length)];
    }
    return code;
  }

  function pickCategory(dbIndex, groupFilter, usedCategoryIds, rng = Math.random) {
    const filtered = (!groupFilter || groupFilter === CATEGORY_GROUPS.ALL)
      ? dbIndex.list
      : dbIndex.list.filter(c => c.group === groupFilter);
    const poolBase = filtered.length > 0 ? filtered : dbIndex.list;
    const fresh = poolBase.filter(c => !(usedCategoryIds || []).includes(c.id));
    const pool = fresh.length > 0 ? fresh : poolBase;
    return pool[Math.floor(rng() * pool.length)];
  }

  function createMatchState({ players, settings, roomCode = 'SOLO', mode = GAME_MODES.BOTS }) {
    const safeHearts = GAME_CONFIG.ALLOWED_HEARTS.includes(Number(settings?.startingHearts))
      ? Number(settings.startingHearts)
      : GAME_CONFIG.DEFAULT_HEARTS;
    const safeBufSec = GAME_CONFIG.ALLOWED_BUFFERS_SEC.includes(Number(settings?.safetyBufferSec))
      ? Number(settings.safetyBufferSec)
      : GAME_CONFIG.DEFAULT_SAFETY_BUFFER_MS / 1000;

    return {
      roomCode,
      mode,
      phase: MATCH_PHASES.LOBBY,
      settings: {
        startingHearts: safeHearts,
        safetyBufferMs: safeBufSec * 1000,
        categoryGroup: settings?.categoryGroup || CATEGORY_GROUPS.ALL,
        legendaryHeals: Boolean(settings?.legendaryHeals !== false),
      },
      players: players.map(p => ({
        id: p.id,
        name: String(p.name || 'Giocatore').trim().slice(0, GAME_CONFIG.MAX_NICKNAME_LEN) || 'Giocatore',
        emoji: p.emoji || '🐡',
        isBot: Boolean(p.isBot),
        isHost: Boolean(p.isHost),
        hearts: safeHearts,
        maxHearts: safeHearts,
        points: 0,
        answersCount: 0,
        legendaryCount: 0,
        alive: true,
        tierWeights: p.tierWeights || null,
      })),
      round: 0,
      usedCategoryIds: [],
      categoryId: null,
      categoryPrompt: '',
      categoryIcon: '🐡',
      categoryGroup: '',
      usedAnswers: [], // [{ canonical, canonicalNorm, tier, points, playerName, override }]
      activePlayerIndex: 0,
      fuseDeadlineMs: 0,
      fuseTotalMs: 0,
      liveTyping: '',
      lastFeedback: null,
      lastRejected: null, // { playerId, text }
      lastBoom: null, // { playerName, playerId, eliminated }
      rarestAnswer: null, // { canonical, tier, points, playerName, categoryPrompt }
      winnerId: null,
    };
  }

  function getAlivePlayers(state) {
    return state.players.filter(p => p.alive);
  }

  function getActivePlayer(state) {
    const p = state.players[state.activePlayerIndex];
    if (p && p.alive) return p;
    const alive = getAlivePlayers(state);
    return alive[0] || null;
  }

  function findNextAliveIndex(state, startIdx) {
    const n = state.players.length;
    for (let step = 1; step <= n; step++) {
      const idx = (startIdx + step) % n;
      if (state.players[idx].alive) return idx;
    }
    return startIdx;
  }

  function startCategoryRound(state, dbIndex, nowMs, rng = Math.random) {
    const cat = pickCategory(dbIndex, state.settings.categoryGroup, state.usedCategoryIds, rng);
    state.round += 1;
    if (!state.usedCategoryIds.includes(cat.id)) {
      state.usedCategoryIds.push(cat.id);
    }
    state.phase = MATCH_PHASES.PLAYING;
    state.categoryId = cat.id;
    state.categoryPrompt = cat.prompt;
    state.categoryIcon = cat.icon;
    state.categoryGroup = cat.group;
    state.usedAnswers = [];
    state.liveTyping = '';
    state.lastRejected = null;
    state.lastBoom = null;

    if (!state.players[state.activePlayerIndex] || !state.players[state.activePlayerIndex].alive) {
      state.activePlayerIndex = findNextAliveIndex(state, state.activePlayerIndex);
    }

    const fuseMs = rollHiddenFuseMs(rng);
    state.fuseTotalMs = fuseMs;
    state.fuseDeadlineMs = nowMs + fuseMs;
    state.lastFeedback = {
      type: 'ROUND_START',
      text: `Nuova categoria: ${cat.prompt}`,
      at: nowMs,
    };
    return cat;
  }

  function recordAcceptedAnswer(state, player, answerInfo, nowMs, isOverride = false) {
    player.points += answerInfo.points;
    player.answersCount += 1;
    let healed = false;
    if (answerInfo.tier === RARITY_TIERS.LEGGENDARIO) {
      player.legendaryCount += 1;
      if (state.settings.legendaryHeals && player.hearts < player.maxHearts) {
        player.hearts += 1;
        healed = true;
      }
    }

    const pill = {
      canonical: answerInfo.canonical,
      canonicalNorm: answerInfo.canonicalNorm,
      tier: answerInfo.tier,
      points: answerInfo.points,
      playerName: player.name,
      playerId: player.id,
      healed,
      override: isOverride,
      fuzzy: Boolean(answerInfo.fuzzy),
    };
    state.usedAnswers.unshift(pill);

    const newRank = GAME_CONFIG.RARITY_RANK[answerInfo.tier];
    const oldRank = state.rarestAnswer ? GAME_CONFIG.RARITY_RANK[state.rarestAnswer.tier] : 0;
    if (!state.rarestAnswer || newRank > oldRank || (newRank === oldRank && answerInfo.points > state.rarestAnswer.points)) {
      state.rarestAnswer = {
        canonical: answerInfo.canonical,
        tier: answerInfo.tier,
        points: answerInfo.points,
        playerName: player.name,
        categoryPrompt: state.categoryPrompt,
      };
    }

    state.lastRejected = null;
    state.liveTyping = '';
    const nextIdx = findNextAliveIndex(state, state.activePlayerIndex);
    state.activePlayerIndex = nextIdx;
    state.fuseDeadlineMs = computeNextDeadline(nowMs, state.fuseDeadlineMs, state.settings.safetyBufferMs);
    state.lastFeedback = {
      type: 'ACCEPTED',
      ...pill,
      at: nowMs,
    };
    return pill;
  }

  function submitTurnAnswer(state, dbIndex, playerId, rawInput, nowMs) {
    if (state.phase !== MATCH_PHASES.PLAYING) {
      return { ok: false, reason: 'NOT_PLAYING' };
    }
    const active = getActivePlayer(state);
    if (!active || active.id !== playerId) {
      return { ok: false, reason: 'NOT_YOUR_TURN' };
    }
    const cat = dbIndex.indexById.get(state.categoryId);
    if (!cat) {
      return { ok: false, reason: 'NO_CATEGORY' };
    }

    const usedSet = new Set(state.usedAnswers.map(a => a.canonicalNorm));
    const check = validateAnswer(cat, usedSet, rawInput);
    if (!check.ok) {
      if (check.reason === 'INVALID') {
        state.lastRejected = { playerId: active.id, playerName: active.name, text: rawInput.trim() };
      }
      state.lastFeedback = {
        type: check.reason,
        text: check.reason === 'DUPLICATE'
          ? `Già detto! (${check.canonical})`
          : check.reason === 'EMPTY'
            ? 'Scrivi una risposta!'
            : `"${rawInput.trim()}" non è in lista!`,
        canonical: check.canonical || null,
        at: nowMs,
      };
      return check;
    }

    const pill = recordAcceptedAnswer(state, active, check, nowMs, false);
    return { ok: true, pill };
  }

  function applyHostOverride(state, rawText, nowMs) {
    if (state.phase !== MATCH_PHASES.PLAYING || !state.lastRejected) {
      return { ok: false, reason: 'NO_REJECTED' };
    }
    const active = getActivePlayer(state);
    if (!active || active.id !== state.lastRejected.playerId) {
      return { ok: false, reason: 'STALE_OVERRIDE' };
    }
    const cleanText = String(rawText || state.lastRejected.text || '').trim();
    const norm = normalizeItalian(cleanText);
    if (!norm) return { ok: false, reason: 'EMPTY' };
    if (state.usedAnswers.some(a => a.canonicalNorm === norm)) {
      return { ok: false, reason: 'DUPLICATE' };
    }
    const tier = GAME_CONFIG.HOST_OVERRIDE_TIER;
    const pill = recordAcceptedAnswer(state, active, {
      canonical: cleanText,
      canonicalNorm: norm,
      tier,
      points: GAME_CONFIG.RARITY_POINTS[tier],
      fuzzy: false,
    }, nowMs, true);
    return { ok: true, pill };
  }

  function handleFuseExplosion(state, nowMs) {
    if (state.phase !== MATCH_PHASES.PLAYING) return { ok: false };
    const victim = getActivePlayer(state);
    if (!victim) return { ok: false };

    victim.hearts = Math.max(0, victim.hearts - 1);
    const eliminated = victim.hearts <= 0;
    if (eliminated) victim.alive = false;

    state.lastBoom = {
      playerId: victim.id,
      playerName: victim.name,
      playerEmoji: victim.emoji,
      eliminated,
      at: nowMs,
    };
    state.liveTyping = '';
    state.lastRejected = null;
    state.lastFeedback = {
      type: 'BOOM',
      text: eliminated
        ? `BOOM! ${victim.name} è eliminato!`
        : `BOOM! ${victim.name} perde 1 cuore!`,
      at: nowMs,
    };

    const alive = getAlivePlayers(state);
    if (alive.length <= 1) {
      const winner = alive[0] || [...state.players].sort((a, b) => b.points - a.points)[0];
      if (winner && alive.length === 1) {
        winner.points += GAME_CONFIG.SURVIVOR_BONUS_POINTS;
      }
      state.winnerId = winner ? winner.id : null;
      state.phase = MATCH_PHASES.FINISHED;
    } else {
      state.activePlayerIndex = findNextAliveIndex(state, state.activePlayerIndex);
      state.phase = MATCH_PHASES.BOOM;
    }

    return { ok: true, victim, eliminated, finished: state.phase === MATCH_PHASES.FINISHED };
  }

  function pickBotAnswer(dbIndex, state, bot, rng = Math.random) {
    const cat = dbIndex.indexById.get(state.categoryId);
    if (!cat) return null;
    const usedSet = new Set(state.usedAnswers.map(a => a.canonicalNorm));
    const weights = bot.tierWeights || [40, 35, 20, 5];
    const tiersOrder = [
      RARITY_TIERS.COMUNE,
      RARITY_TIERS.NON_COMUNE,
      RARITY_TIERS.RARO,
      RARITY_TIERS.LEGGENDARIO,
    ];
    const total = weights.reduce((a, b) => a + b, 0);
    let r = rng() * total;
    let preferredIdx = 0;
    for (let i = 0; i < tiersOrder.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        preferredIdx = i;
        break;
      }
    }

    const searchOrder = [
      tiersOrder[preferredIdx],
      ...tiersOrder.filter((_, idx) => idx !== preferredIdx),
    ];

    for (const tier of searchOrder) {
      const tierList = cat.byTier[tier];
      const cap = Math.min(tierList.length, GAME_CONFIG.BOT_SAMPLE_CAP_PER_TIER);
      const headCandidates = [];
      for (let i = 0; i < cap; i++) {
        if (!usedSet.has(tierList[i].canonicalNorm)) headCandidates.push(tierList[i]);
      }
      if (headCandidates.length > 0) {
        return headCandidates[Math.floor(rng() * headCandidates.length)].canonical;
      }
      const candidates = tierList.filter(e => !usedSet.has(e.canonicalNorm));
      if (candidates.length > 0) {
        return candidates[Math.floor(rng() * candidates.length)].canonical;
      }
    }
    return null;
  }

  function getStandings(state) {
    return [...state.players].sort((a, b) => {
      if (a.id === state.winnerId) return -1;
      if (b.id === state.winnerId) return 1;
      if (a.alive !== b.alive) return a.alive ? -1 : 1;
      if (b.points !== a.points) return b.points - a.points;
      return b.hearts - a.hearts;
    });
  }

  return {
    RARITY_TIERS,
    GAME_MODES,
    CATEGORY_GROUPS,
    MATCH_PHASES,
    GAME_CONFIG,
    normalizeItalian,
    levenshtein,
    collectCategories,
    buildCategoryIndex,
    validateAnswer,
    rollHiddenFuseMs,
    computeNextDeadline,
    generateRoomCode,
    createMatchState,
    getAlivePlayers,
    getActivePlayer,
    startCategoryRound,
    submitTurnAnswer,
    applyHostOverride,
    handleFuseExplosion,
    pickBotAnswer,
    getStandings,
  };
});
