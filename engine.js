// PESCE PALLA PARTY — Motore di gioco puro (Zero magic numbers, Lazy Theme Packs, 0ms validazione accurata)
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

  const THEME_PACKS = Object.freeze({
    ALL: 'TUTTE',
    GENERICO: 'GENERICO',
    CINEMA: 'CINEMA',
    GEOGRAFIA: 'GEOGRAFIA',
    SPORT: 'SPORT',
    ANIMAZIONE: 'ANIMAZIONE',
    CIBO: 'CIBO',
    MUSICA: 'MUSICA',
    NATURA: 'NATURA',
  });

  // Alias backwards-compatible per codice esistente
  const CATEGORY_GROUPS = THEME_PACKS;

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
    RESULTS_DELAY_MS: 1800,
    TICK_INTERVAL_MS: 80,
    BUBBLE_DISPLAY_MS: 3000,
    TOAST_DEFAULT_MS: 2500,
    PACK_LOAD_TIMEOUT_MS: 45000,
    JOIN_ROOM_TIMEOUT_MS: 12000,
    JOIN_ROOM_RETRY_COUNT: 1,
    JOIN_ROOM_RETRY_DELAY_MS: 800,
    ICE_SERVERS: Object.freeze([
      Object.freeze({ urls: 'stun:stun.l.google.com:19302' }),
      Object.freeze({ urls: 'stun:stun1.l.google.com:19302' }),
      Object.freeze({ urls: 'stun:stun.cloudflare.com:3478' }),
      Object.freeze({
        urls: 'turn:openrelay.metered.ca:80',
        username: 'openrelayproject',
        credential: 'openrelayproject',
      }),
      Object.freeze({
        urls: 'turn:openrelay.metered.ca:443',
        username: 'openrelayproject',
        credential: 'openrelayproject',
      }),
      Object.freeze({
        urls: 'turn:openrelay.metered.ca:443?transport=tcp',
        username: 'openrelayproject',
        credential: 'openrelayproject',
      }),
    ]),
    SURVIVOR_BONUS_POINTS: 150,
    HEART_BONUS_THRESHOLD_POINTS: 500,
    RECENT_CATEGORY_HISTORY_LIMIT: 220,
    BROAD_FAMILY_PICK_WEIGHT: 0.3,
    SIMILAR_FAMILY_PICK_WEIGHT: 0.75,
    DEFAULT_CATEGORY_PICK_WEIGHT: 1.0,
    HOST_OVERRIDE_TIER: RARITY_TIERS.RARO,
    ROOM_CODE_LEN: 4,
    ROOM_CODE_ALPHABET: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
    PEER_PREFIX: 'pescepalla-it-',
    TYPING_THROTTLE_MS: 120,
    MAX_NICKNAME_LEN: 16,
    MAX_TYPING_PREVIEW_LEN: 40,
    MIN_PLAYABLE_ANSWERS: 15,
    MIN_ARTICLE_REMAINDER_LEN: 2,
    MIN_ENGLISH_THE_REMAINDER_LEN: 3,
    MIN_PAREN_STRIP_LEN: 3,
    MIN_HYPHEN_JOIN_LEN: 3,
    MIN_FUZZY_LEN_1: 5,
    MIN_FUZZY_LEN_2: 9,
    MIN_FUZZY_LEN_3: 13,
    MIN_PARTIAL_TOKEN_LEN: 4,
    MIN_PHONETIC_LEN: 5,
    FUZZY_DIST_1: 1,
    FUZZY_DIST_2: 2,
    FUZZY_DIST_3: 3,
    LEVENSHTEIN_ABORT_SENTINEL: 99,
    FUZZY_POOL_LIMIT: 2500,
    URGENCY_SWEAT_THRESHOLD: 0.5,
    URGENCY_DANGER_THRESHOLD: 0.72,
    BEAT_MIN_GAP_MS: 165,
    BEAT_BASE_GAP_MS: 940,
    BEAT_URGENCY_RANGE_MS: 755,
    PUFFER_MIN_SCALE: 0.86,
    PUFFER_SCALE_GROWTH: 0.44,
    BUBBLES_BG_COUNT: 20,
    FX_RIPPLE_MS: 680,
    FX_SCORE_MS: 1100,
    FX_PARTICLE_MS: 750,
    FX_PARTICLES_BOOM: 24,
    FX_PARTICLES_LEGENDARY: 18,
    FX_PARTICLES_RARE: 12,
    DEFAULT_BOT_COUNT: 3,
    DEFAULT_BOT_TIER_WEIGHTS: Object.freeze([40, 35, 20, 5]),
    BOT_SAMPLE_CAP_PER_TIER: 120,
    BOT_MIN_DELAY_MS: 1400,
    BOT_MAX_DELAY_MS: 4400,
    BOT_MIN_REMAINING_MS: 1200,
    BOT_SAFETY_MARGIN_MS: 1600,
    BOT_JITTER_FLOOR_MS: 200,
    BOT_TYPING_FRACTION: 0.68,
    BOT_INITIAL_THINK_MS: 420,
    BOT_SUBMIT_DELAY_MS: 240,
    BOT_MIN_KEYSTROKE_MS: 85,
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
      TUTTE: 'Tutti gli 8 Pacchetti',
      GENERICO: 'Cose in un XXX & Generico',
      CINEMA: 'Cinema & Serie TV',
      GEOGRAFIA: 'Geografia & Viaggi',
      SPORT: 'Sport: Calcio, NBA & Altri',
      ANIMAZIONE: 'Cartoni, Anime & Videogiochi',
      CIBO: 'Cibo, Cucina & Vita Quotidiana',
      MUSICA: 'Musica, Celebrità & Brand',
      NATURA: 'Natura, Animali, Scienza & Mitologia',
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

  const ENGLISH_THE_PREFIX = 'the ';

  function normalizeItalian(raw) {
    if (typeof raw !== 'string') return '';
    let s = raw.trim().toLowerCase();
    // Decompose accents -> ASCII
    s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    // Normalize & connector before punctuation cleanup
    s = s.replace(/&/g, ' & ');
    // Replace apostrophes/hyphens/punctuation with spaces (keep & temporarily for variant expansion, then strip)
    s = s.replace(/['’‘`"“”\-–—_./(),:;!?+&]+/g, ' ');
    // Collapse multiple spaces
    s = s.replace(/\s+/g, ' ').trim();
    // Strip leading Italian article once (only if remaining >= MIN_ARTICLE_REMAINDER_LEN)
    for (const art of ITALIAN_ARTICLES) {
      if (s.startsWith(art) && s.length - art.length >= GAME_CONFIG.MIN_ARTICLE_REMAINDER_LEN) {
        s = s.slice(art.length).trim();
        break;
      }
    }
    return s;
  }

  function expandNormalizedVariants(raw, allowEnglishArticleStrip = true) {
    const out = [];
    const seen = new Set();
    const pushNorm = str => {
      const n = normalizeItalian(str);
      if (n && !seen.has(n)) {
        seen.add(n);
        out.push(n);
      }
    };

    if (typeof raw !== 'string' || !raw.trim()) return out;
    pushNorm(raw);

    // Closed/joined hyphen variant (e.g. "Wi-Fi" <-> "wifi", "Covid-19" <-> "covid19", "e-gate" <-> "egate")
    if (/[\-–—]/.test(raw)) {
      const joinedNorm = normalizeItalian(raw.replace(/[\-–—]+/g, ''));
      if (joinedNorm && joinedNorm.length >= GAME_CONFIG.MIN_HYPHEN_JOIN_LEN && !seen.has(joinedNorm)) {
        seen.add(joinedNorm);
        out.push(joinedNorm);
      }
    }

    // Connector equivalences: "&" <-> "e" / "and", and symmetrical " e " <-> " and "
    if (raw.includes('&')) {
      pushNorm(raw.replace(/&/g, ' e '));
      pushNorm(raw.replace(/&/g, ' and '));
    }
    const baseSnapshot = [...out];
    for (const n of baseSnapshot) {
      if (n.includes(' e ')) {
        pushNorm(n.replace(/\be\b/g, 'and'));
      }
      if (n.includes(' and ')) {
        pushNorm(n.replace(/\band\b/g, 'e'));
      }
    }

    // Strip parenthetical disambiguators as secondary variant (e.g. "Morfeo (Sandman)" -> "morfeo", "Kempten (Allgäu)" -> "kempten")
    if (raw.includes('(') && raw.includes(')')) {
      const withoutParens = raw.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
      const strippedNorm = normalizeItalian(withoutParens);
      if (strippedNorm && strippedNorm.length >= GAME_CONFIG.MIN_PAREN_STRIP_LEN && !seen.has(strippedNorm)) {
        seen.add(strippedNorm);
        out.push(strippedNorm);
      }
    }

    // Safe English leading "the " stripping (e.g., "The Matrix" -> "matrix")
    if (allowEnglishArticleStrip) {
      const snapshot = [...out];
      for (const n of snapshot) {
        if (n.startsWith(ENGLISH_THE_PREFIX) && n.length - ENGLISH_THE_PREFIX.length >= GAME_CONFIG.MIN_ENGLISH_THE_REMAINDER_LEN) {
          const stripped = n.slice(ENGLISH_THE_PREFIX.length).trim();
          if (stripped && !seen.has(stripped)) {
            seen.add(stripped);
            out.push(stripped);
          }
        }
      }
    }
    return out;
  }

  const GENERIC_PARTIAL_TOKENS = new Set([
    'new', 'old', 'san', 'santa', 'santo', 'saint', 'monte', 'porto', 'villa', 'rio',
    'la', 'el', 'los', 'las', 'de', 'di', 'da', 'del', 'della', 'delle', 'dei', 'degli',
    'the', 'of', 'and', 'for', 'in', 'on', 'at', 'to', 'by', 'with', 'non', 'con', 'per',
    'mr', 'mrs', 'ms', 'dr', 'prof', 'sir', 'king', 'queen', 'prince', 'princess',
    'fc', 'ac', 'sc', 'cd', 'cf', 'as', 'ss', 'us', 'rc', 'united', 'city', 'town',
    'club', 'team', 'real', 'inter', 'sporting', 'atletico', 'dinamo',
    'red', 'blue', 'black', 'white', 'green', 'yellow', 'gold', 'silver',
    'star', 'stars', 'super', 'big', 'little', 'mini', 'mega', 'max',
    'man', 'men', 'woman', 'boy', 'girl', 'young', 'baby', 'kid',
    'lord', 'lady', 'captain', 'capitan', 'cap', 'general', 'doctor', 'dottor',
    'padre', 'madre', 'fratello', 'sorella', 'zio', 'zia', 'nonno', 'nonna',
    're', 'regina', 'principe', 'principessa', 'san', 'via', 'corso', 'piazza',
  ]);

  function phoneticKey(raw) {
    if (typeof raw !== 'string') return '';
    return raw
      .replace(/ph/g, 'f')
      .replace(/ck/g, 'k')
      .replace(/qu/g, 'k')
      .replace(/ch/g, 'k')
      .replace(/sh/g, 's')
      .replace(/c([eiy])/g, 's$1')
      .replace(/g([eiy])/g, 'j$1')
      .replace(/y/g, 'i')
      .replace(/w/g, 'v')
      .replace(/x/g, 'ks')
      .replace(/([a-z0-9])\1+/g, '$1');
  }

  const NO_PARTIAL_TOKEN_ID_PATTERNS = [
    /^malattie/,
    /citta/,
    /capitali/,
    /^stati_/,
    /comuni/,
    /regioni/,
    /nazioni/,
    /elementi_chimici/,
  ];

  function allowsPartialTokenForCategory(cat) {
    if (!cat) return false;
    if (typeof cat.allowPartialToken === 'boolean') return cat.allowPartialToken;
    const id = String(cat.id || '');
    return !NO_PARTIAL_TOKEN_ID_PATTERNS.some(re => re.test(id));
  }

  function levenshtein(a, b, maxAllowed = GAME_CONFIG.FUZZY_DIST_3) {
    if (a === b) return 0;
    const m = a.length;
    const n = b.length;
    if (m === 0) return n;
    if (n === 0) return m;
    if (Math.abs(m - n) > maxAllowed) return GAME_CONFIG.LEVENSHTEIN_ABORT_SENTINEL;
    // Optimal string alignment (Damerau-Levenshtein): adjacent transpositions cost 1
    let prevPrev = null;
    let prev = new Array(n + 1);
    let curr = new Array(n + 1);
    for (let j = 0; j <= n; j++) prev[j] = j;
    for (let i = 1; i <= m; i++) {
      curr[0] = i;
      let minRow = curr[0];
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        let val = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          val = Math.min(val, prevPrev[j - 2] + 1);
        }
        curr[j] = val;
        if (val < minRow) minRow = val;
      }
      if (minRow > maxAllowed) return GAME_CONFIG.LEVENSHTEIN_ABORT_SENTINEL;
      prevPrev = prev;
      prev = curr;
      curr = new Array(n + 1);
    }
    return prev[n];
  }

  function maxAllowedTypos(len) {
    if (len >= GAME_CONFIG.MIN_FUZZY_LEN_3) return GAME_CONFIG.FUZZY_DIST_3;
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

  function createRegistry() {
    return {
      indexById: new Map(),
      seenById: new Map(),
      list: [],
      loadedPacks: new Set(),
      pendingInherits: [],
      totalCanonical: 0,
      totalAliases: 0,
    };
  }

  function resolveValidationPolicy(cat) {
    const manifest = (typeof window !== 'undefined' && window.PUFFER_PACK_MANIFEST)
      ? window.PUFFER_PACK_MANIFEST
      : null;
    const manifestMeta = manifest && manifest.CATEGORY_BY_ID ? manifest.CATEGORY_BY_ID[cat.id] : null;
    const policy = (manifestMeta && manifestMeta.validationPolicy) || {};
    return {
      allowFuzzy: typeof cat.allowFuzzy === 'boolean'
        ? cat.allowFuzzy
        : (typeof policy.allowFuzzy === 'boolean' ? policy.allowFuzzy : true),
      allowEnglishArticleStrip: typeof cat.allowEnglishArticleStrip === 'boolean'
        ? cat.allowEnglishArticleStrip
        : (typeof policy.allowEnglishArticleStrip === 'boolean' ? policy.allowEnglishArticleStrip : true),
    };
  }

  function applyInheritanceRule(registry, targetId, rule) {
    const target = registry.indexById.get(targetId);
    const targetSeen = registry.seenById.get(targetId);
    const src = registry.indexById.get(rule && rule.id);
    if (!target || !targetSeen || !src) return false;

    const excluded = new Set(target.excludeNorms);
    for (const rawEx of (rule.exclude || [])) {
      for (const v of expandNormalizedVariants(rawEx, target.allowEnglishArticleStrip)) {
        excluded.add(v);
      }
    }

    const inheritedCanonicals = new Map();
    let addedCanonicals = 0;
    let addedAliases = 0;
    for (const tierEnum of Object.values(RARITY_TIERS)) {
      for (const entry of src.byTier[tierEnum]) {
        if (excluded.has(entry.canonicalNorm)) continue;
        const canonVariants = expandNormalizedVariants(entry.canonical, target.allowEnglishArticleStrip);
        if (canonVariants.some(v => excluded.has(v))) continue;
        if (targetSeen.has(entry.canonicalNorm)) {
          // Canonical already exists in target (e.g., from compact pack) — still merge source aliases!
          const existingEntry = target.exactMap.get(entry.canonicalNorm);
          if (existingEntry) inheritedCanonicals.set(entry.canonicalNorm, existingEntry);
          continue;
        }
        targetSeen.add(entry.canonicalNorm);
        target.byTier[tierEnum].push(entry);
        inheritedCanonicals.set(entry.canonicalNorm, entry);
        addedCanonicals += 1;
      }
    }

    for (const term of src.searchTerms) {
      if (excluded.has(term.norm)) continue;
      const entry = inheritedCanonicals.get(term.entry.canonicalNorm);
      if (!entry) continue;
      if (!target.exactMap.has(term.norm)) {
        target.exactMap.set(term.norm, entry);
        target.searchTerms.push({ norm: term.norm, entry });
        if (term.norm !== entry.canonicalNorm) addedAliases += 1;
        const fuzzyEligible = (entry.tier === RARITY_TIERS.COMUNE || entry.tier === RARITY_TIERS.NON_COMUNE);
        if (fuzzyEligible && target.fuzzyTerms.length < GAME_CONFIG.FUZZY_POOL_LIMIT) {
          target.fuzzyTerms.push({ norm: term.norm, entry });
        }
      }
    }

    target.canonicalCount = targetSeen.size;
    registry.totalCanonical += addedCanonicals;
    registry.totalAliases += addedAliases;
    return true;
  }

  function registerPack(registry, packId, categories, compactPacks = null) {
    if (!registry || !Array.isArray(categories)) return registry;
    if (packId && registry.loadedPacks.has(packId)) {
      return registry;
    }

    const newlyAdded = [];

    function ingestLine(rawItem, tierEnum, catObj, seenCanonicalNorm, addToFuzzy) {
      if (typeof rawItem !== 'string' || !rawItem.trim()) return false;
      const parts = rawItem.split('|');
      const canonical = parts[0].trim();
      const canonicalVariants = expandNormalizedVariants(canonical, catObj.allowEnglishArticleStrip);
      const canonicalNorm = canonicalVariants[0] || '';
      if (!canonicalNorm || seenCanonicalNorm.has(canonicalNorm)) return false;

      // Enforce explicit prompt exclusions before accepting canonical
      for (const v of canonicalVariants) {
        if (catObj.excludeNorms.has(v)) return false;
      }

      seenCanonicalNorm.add(canonicalNorm);
      const entry = {
        canonical,
        canonicalNorm,
        tier: tierEnum,
        points: GAME_CONFIG.RARITY_POINTS[tierEnum],
      };
      catObj.byTier[tierEnum].push(entry);
      registry.totalCanonical += 1;

      for (let i = 0; i < parts.length; i++) {
        const rawPart = parts[i].trim();
        if (!rawPart) continue;
        const variants = expandNormalizedVariants(rawPart, catObj.allowEnglishArticleStrip);
        for (let vi = 0; vi < variants.length; vi++) {
          const norm = variants[vi];
          if (!norm || catObj.excludeNorms.has(norm)) continue;
          if (!catObj.exactMap.has(norm)) {
            catObj.exactMap.set(norm, entry);
            const pair = { norm, entry };
            catObj.searchTerms.push(pair);
            if (addToFuzzy && catObj.fuzzyTerms.length < GAME_CONFIG.FUZZY_POOL_LIMIT) {
              catObj.fuzzyTerms.push(pair);
            }
            if (i > 0 || vi > 0) registry.totalAliases += 1;
          }
        }
      }
      return true;
    }

    for (const cat of categories) {
      if (!cat || !cat.id || registry.indexById.has(cat.id)) continue;

      const policy = resolveValidationPolicy(cat);
      const manifest = (typeof window !== 'undefined' && window.PUFFER_PACK_MANIFEST)
        ? window.PUFFER_PACK_MANIFEST
        : null;
      const manifestMeta = manifest && manifest.CATEGORY_BY_ID
        ? manifest.CATEGORY_BY_ID[cat.id]
        : null;
      const isNew = Boolean(cat.isNew || (manifestMeta && manifestMeta.isNew));
      const excludeNorms = new Set();
      if (Array.isArray(cat.exclude)) {
        for (const rawEx of cat.exclude) {
          for (const v of expandNormalizedVariants(rawEx, policy.allowEnglishArticleStrip)) {
            excludeNorms.add(v);
          }
        }
      }

      const built = {
        id: cat.id,
        group: packId || cat.group,
        packId: packId || cat.group,
        prompt: cat.prompt,
        icon: cat.icon || '🐡',
        allowFuzzy: policy.allowFuzzy,
        allowPartialToken: allowsPartialTokenForCategory(cat),
        allowEnglishArticleStrip: policy.allowEnglishArticleStrip,
        isNew,
        excludeNorms,
        exactMap: new Map(),
        byTier: {
          [RARITY_TIERS.COMUNE]: [],
          [RARITY_TIERS.NON_COMUNE]: [],
          [RARITY_TIERS.RARO]: [],
          [RARITY_TIERS.LEGGENDARIO]: [],
        },
        searchTerms: [],
        fuzzyTerms: [],
        canonicalCount: 0,
      };
      const seenCanonicalNorm = new Set();

      // 1) Curated tier arrays (fuzzy typo tolerance limited to COMUNE & NON_COMUNE to prevent false-positive hits on obscure RARO/LEGGENDARIO entries)
      for (const [rawKey, tierEnum] of Object.entries(GAME_CONFIG.TIER_KEY_MAP)) {
        const items = (cat.tiers && Array.isArray(cat.tiers[rawKey])) ? cat.tiers[rawKey] : [];
        const allowFuzzy = (tierEnum === RARITY_TIERS.COMUNE || tierEnum === RARITY_TIERS.NON_COMUNE);
        for (const rawItem of items) {
          ingestLine(rawItem, tierEnum, built, seenCanonicalNorm, allowFuzzy);
        }
      }

      // 2) Compact newline-delimited external datasets (e.g., GeoNames world cities)
      const packObj = (compactPacks && cat.compactPackKey) ? compactPacks[cat.compactPackKey] : null;
      if (packObj) {
        for (const [rawKey, tierEnum] of Object.entries(GAME_CONFIG.TIER_KEY_MAP)) {
          const blob = packObj[rawKey];
          if (typeof blob !== 'string' || !blob) continue;
          const allowFuzzy = (tierEnum === RARITY_TIERS.COMUNE || tierEnum === RARITY_TIERS.NON_COMUNE);
          const lines = blob.split('\n');
          for (let i = 0; i < lines.length; i++) {
            ingestLine(lines[i], tierEnum, built, seenCanonicalNorm, allowFuzzy);
          }
        }
      }

      built.canonicalCount = seenCanonicalNorm.size;
      registry.indexById.set(cat.id, built);
      registry.seenById.set(cat.id, seenCanonicalNorm);
      registry.list.push(built);
      newlyAdded.push(cat);
    }

    // Queue & resolve inheritFrom rules (works within pack and across lazy packs)
    for (const cat of newlyAdded) {
      if (Array.isArray(cat.inheritFrom)) {
        for (const rule of cat.inheritFrom) {
          registry.pendingInherits.push({ targetId: cat.id, rule });
        }
      }
    }

    const stillPending = [];
    for (const item of registry.pendingInherits) {
      const done = applyInheritanceRule(registry, item.targetId, item.rule);
      if (!done) stillPending.push(item);
    }
    registry.pendingInherits = stillPending;

    if (packId) registry.loadedPacks.add(packId);
    return registry;
  }

  function buildCategoryIndex(categories, compactPacks = null) {
    const registry = createRegistry();
    registerPack(registry, null, categories, compactPacks);
    return registry;
  }

  function validateAnswer(categoryIndexObj, usedCanonicalNorms, rawInput) {
    if (!categoryIndexObj) {
      return { ok: false, reason: 'NO_CATEGORY' };
    }
    const allowEnStrip = categoryIndexObj.allowEnglishArticleStrip !== false;
    const inputVariants = expandNormalizedVariants(rawInput, allowEnStrip);
    const norm = inputVariants[0] || '';
    if (!norm || norm.length < 1) {
      return { ok: false, reason: 'EMPTY' };
    }

    // Explicit prompt-accuracy exclusion check BEFORE exact or fuzzy matching
    if (categoryIndexObj.excludeNorms && categoryIndexObj.excludeNorms.size > 0) {
      for (const v of inputVariants) {
        if (categoryIndexObj.excludeNorms.has(v)) {
          return { ok: false, reason: 'INVALID', normalized: norm, excluded: true };
        }
      }
    }

    const used = usedCanonicalNorms instanceof Set ? usedCanonicalNorms : new Set(usedCanonicalNorms || []);

    // 1. Exact normalized match (canonical, aliases, connector/article variants)
    let hit = null;
    for (const v of inputVariants) {
      const candidate = categoryIndexObj.exactMap.get(v);
      if (candidate) {
        hit = candidate;
        break;
      }
    }
    let fuzzy = false;

    // 2. Smart token / partial-word match & fuzzy Damerau-Levenshtein + phonetic fallback
    const canFuzzy = categoryIndexObj.allowFuzzy !== false;
    if (!hit && canFuzzy) {
      const fuzzyPool = categoryIndexObj.fuzzyTerms || categoryIndexObj.searchTerms;
      const maxDist = maxAllowedTypos(norm.length);
      const inputTokens = norm.split(' ').filter(Boolean);

      // 2a. Partial-word token match (e.g. "homer" -> "Homer Simpson", "flanders" -> "Ned Flanders")
      const canPartialToken = categoryIndexObj.allowPartialToken !== false;
      if (canPartialToken && inputTokens.length === 1 && norm.length >= GAME_CONFIG.MIN_PARTIAL_TOKEN_LEN && !GENERIC_PARTIAL_TOKENS.has(norm)) {
        let bestUnused = null;
        let bestUsed = null;
        for (const item of categoryIndexObj.searchTerms) {
          if (!item.norm.includes(' ')) continue;
          const tokens = item.norm.split(' ');
          if (tokens.includes(norm)) {
            if (!used.has(item.entry.canonicalNorm)) {
              if (!bestUnused || GAME_CONFIG.RARITY_RANK[item.entry.tier] < GAME_CONFIG.RARITY_RANK[bestUnused.tier]) {
                bestUnused = item.entry;
              }
            } else if (!bestUsed) {
              bestUsed = item.entry;
            }
          }
        }
        if (bestUnused || bestUsed) {
          hit = bestUnused || bestUsed;
          fuzzy = true;
        }
      }

      // 2b. Full-string Damerau-Levenshtein (handles swapped letters, missing/extra letters)
      if (!hit && maxDist > 0) {
        let bestDist = maxDist + 1;
        let bestEntry = null;
        for (const item of fuzzyPool) {
          if (Math.abs(item.norm.length - norm.length) > maxDist) continue;
          const d = levenshtein(norm, item.norm, maxDist);
          if (d <= maxDist && d < bestDist) {
            bestDist = d;
            bestEntry = item.entry;
            if (d === GAME_CONFIG.FUZZY_DIST_1 && maxDist === GAME_CONFIG.FUZZY_DIST_1) break;
          }
        }
        if (bestEntry) {
          hit = bestEntry;
          fuzzy = true;
        }
      }

      // 2c. Phonetic / double-letter squash match (e.g. "spageti" -> "spaghetti", "barcelona" -> "barcellona")
      if (!hit && norm.length >= GAME_CONFIG.MIN_PHONETIC_LEN) {
        const inputPk = phoneticKey(norm);
        if (inputPk.length >= GAME_CONFIG.MIN_PARTIAL_TOKEN_LEN) {
          for (const item of fuzzyPool) {
            if (Math.abs(item.norm.length - norm.length) > GAME_CONFIG.FUZZY_DIST_2) continue;
            if (phoneticKey(item.norm) === inputPk) {
              hit = item.entry;
              fuzzy = true;
              break;
            }
          }
        }
      }

      // 2d. Fuzzy single-token match against multi-word entries (e.g. "hmoer" -> "Homer Simpson")
      if (!hit && canPartialToken && inputTokens.length === 1 && norm.length >= GAME_CONFIG.MIN_PARTIAL_TOKEN_LEN && !GENERIC_PARTIAL_TOKENS.has(norm)) {
        const tokMax = maxAllowedTypos(norm.length);
        if (tokMax > 0) {
          let bestDist = tokMax + 1;
          let bestEntry = null;
          for (const item of fuzzyPool) {
            if (!item.norm.includes(' ')) continue;
            const tokens = item.norm.split(' ');
            for (const tk of tokens) {
              if (tk.length < GAME_CONFIG.MIN_PARTIAL_TOKEN_LEN || GENERIC_PARTIAL_TOKENS.has(tk)) continue;
              if (Math.abs(tk.length - norm.length) > tokMax) continue;
              const d = levenshtein(norm, tk, tokMax);
              if (d <= tokMax && d < bestDist) {
                bestDist = d;
                bestEntry = item.entry;
              }
            }
          }
          if (bestEntry) {
            hit = bestEntry;
            fuzzy = true;
          }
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

  function normalizePackSelection(packFilter) {
    if (!packFilter || packFilter === THEME_PACKS.ALL) {
      return null; // null means ALL packs
    }
    if (Array.isArray(packFilter)) {
      const cleaned = packFilter.filter(Boolean);
      if (cleaned.length === 0 || cleaned.includes(THEME_PACKS.ALL)) return null;
      return new Set(cleaned);
    }
    return new Set([packFilter]);
  }

  function getPlayableCategories(dbIndex, packFilter) {
    if (!dbIndex || !Array.isArray(dbIndex.list)) return [];
    const allowedSet = normalizePackSelection(packFilter);
    return dbIndex.list.filter(cat => {
      if (!cat || cat.canonicalCount < GAME_CONFIG.MIN_PLAYABLE_ANSWERS) return false;
      if (!allowedSet) return true;
      return allowedSet.has(cat.packId || cat.group);
    });
  }

  const TOPIC_FAMILY_RULES = Object.freeze([
    // Broad/large overlapping sets (down-weighted AND locked to once per session)
    Object.freeze({ family: 'geo_countries_capitals', broad: true, re: /^(stati_|capitali_|regioni_)/ }),
    Object.freeze({ family: 'geo_cities', broad: true, re: /^(citta_|grandi_citta_|capoluoghi_)/ }),
    Object.freeze({ family: 'football_clubs_nations', broad: true, re: /^(squadre_(calcio|serie_a|premier_league|liga_spagnola|champions_league)|nazionali_calcio|stadi_calcio)$/ }),
    Object.freeze({ family: 'football_people', broad: true, re: /^(calciatori_|vincitori_pallone_doro|allenatori_calcio)/ }),
    Object.freeze({ family: 'basketball_nba', broad: true, re: /^(squadre_nba|giocatori_nba|vincitori_mvp_nba|squadre_basket_)/ }),
    // Similar thematic families (locked to once per session so sessions stay varied)
    Object.freeze({ family: 'geo_water_land', broad: false, re: /^(isole_|fiumi_|laghi_|montagne_|vulcani_|mari_oceani|deserti_)/ }),
    Object.freeze({ family: 'cinema_movies', broad: false, re: /^(film_(oscar|italiani|horror|fantascienza|fantasy|azione|anni_|tarantino|nolan|spielberg|scorsese)|commedie_italiane)/ }),
    Object.freeze({ family: 'cinema_actors_directors', broad: false, re: /^(attori_|registi_famosi|vincitori_oscar_attori)/ }),
    Object.freeze({ family: 'cinema_tv_series', broad: false, re: /^(serie_tv_|sitcom_famose)/ }),
    Object.freeze({ family: 'superheroes_comics', broad: false, re: /^(supereroi_film_tv|film_marvel_mcu|personaggi_marvel|personaggi_dc)$/ }),
    Object.freeze({ family: 'anime_pokemon', broad: false, re: /^pokemon_/ }),
    Object.freeze({ family: 'videogames_titles', broad: false, re: /^(videogiochi|giochi_multiplayer)/ }),
    Object.freeze({ family: 'music_artists', broad: false, re: /^(cantanti_|band_rock_pop|rapper_|artisti_sanremo|dj_produttori)/ }),
    Object.freeze({ family: 'nature_animals', broad: false, re: /^(animali|mammiferi|uccelli|rettili_anfibi|insetti_aracnidi|razze_)/ }),
    Object.freeze({ family: 'food_produce', broad: false, re: /^(frutta_verdura|frutti_tutti|verdure_ortaggi)$/ }),
    Object.freeze({ family: 'body_anatomy', broad: false, re: /^(ossa_corpo_umano|muscoli_corpo_umano|organi_)/ }),
    Object.freeze({ family: 'mythology', broad: false, re: /^(dei_mitologia_|dei_egizi|titani_mostri_greci|creature_mitologiche)/ }),
    Object.freeze({ family: 'materials_fabrics', broad: false, re: /^(materiali_tessuti|metalli_leghe|tessuti_stoffe|materiali_costruzione)$/ }),
    Object.freeze({ family: 'us_pro_teams', broad: false, re: /^squadre_(nfl|nhl|mlb)$/ }),
    Object.freeze({ family: 'weather_wind', broad: false, re: /^(fenomeni_meteo|venti_mondo)$/ }),
  ]);

  function getCategoryTopicMeta(cat) {
    const id = String(cat?.id || '');
    for (const rule of TOPIC_FAMILY_RULES) {
      if (rule.re.test(id)) {
        return {
          family: rule.family,
          weight: rule.broad ? GAME_CONFIG.BROAD_FAMILY_PICK_WEIGHT : GAME_CONFIG.SIMILAR_FAMILY_PICK_WEIGHT,
          broad: rule.broad,
        };
      }
    }
    return { family: null, weight: GAME_CONFIG.DEFAULT_CATEGORY_PICK_WEIGHT, broad: false };
  }

  function pickWeightedFromPool(pool, rng) {
    let total = 0;
    const weights = new Array(pool.length);
    for (let i = 0; i < pool.length; i++) {
      const w = getCategoryTopicMeta(pool[i]).weight;
      weights[i] = w;
      total += w;
    }
    if (total <= 0) return pool[Math.floor(rng() * pool.length)];
    let target = rng() * total;
    for (let i = 0; i < pool.length; i++) {
      target -= weights[i];
      if (target <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  }

  function pickCategory(
    dbIndex,
    groupFilter,
    usedCategoryIds,
    rng = Math.random,
    previousCategoryId = null,
    recentCategoryIds = null,
    previousPackId = null,
    usedTopicFamilies = null
  ) {
    const playable = getPlayableCategories(dbIndex, groupFilter);
    if (playable.length === 0) return null;
    const usedIds = new Set(usedCategoryIds || []);
    const recentList = Array.isArray(recentCategoryIds) ? recentCategoryIds : [];
    const recentSet = new Set(recentList);
    const usedFamilies = new Set(Array.isArray(usedTopicFamilies) ? usedTopicFamilies : []);

    // 1. Prefer categories unused in THIS match
    let pool = playable.filter(c => !usedIds.has(c.id));
    if (pool.length === 0) {
      const nonImmediate = (previousCategoryId && playable.length > 1)
        ? playable.filter(c => c.id !== previousCategoryId)
        : playable;
      pool = nonImmediate.length > 0 ? nonImmediate : playable;
    }

    // 2. Avoid playing two categories from the same large/similar topic family in the same session
    if (usedFamilies.size > 0 && pool.length > 1) {
      const freshFamilyPool = pool.filter(c => {
        const fam = getCategoryTopicMeta(c).family;
        return !fam || !usedFamilies.has(fam);
      });
      if (freshFamilyPool.length > 0) {
        pool = freshFamilyPool;
      }
    }

    // 3. Prefer categories NOT seen in recent cross-match history
    if (recentSet.size > 0 && pool.length > 1) {
      const unseenAcrossMatches = pool.filter(c => !recentSet.has(c.id));
      if (unseenAcrossMatches.length > 0) {
        pool = unseenAcrossMatches;
      } else {
        const recencyPos = new Map();
        recentList.forEach((id, idx) => recencyPos.set(id, idx));
        const sorted = [...pool].sort((a, b) => (recencyPos.get(a.id) ?? -1) - (recencyPos.get(b.id) ?? -1));
        const oldestCount = Math.max(1, Math.ceil(sorted.length / 2));
        pool = sorted.slice(0, oldestCount);
        if (previousCategoryId && pool.length > 1) {
          pool = pool.filter(c => c.id !== previousCategoryId);
        }
      }
    }

    // 4. Avoid picking the same Theme Pack twice in a row when multiple packs are available
    if (previousPackId && pool.length > 1) {
      const otherPack = pool.filter(c => (c.packId || c.group) !== previousPackId);
      if (otherPack.length > 0) {
        pool = otherPack;
      }
    }

    // 4b. Prioritize newly added categories (manifest isNew: true) so players experience them first
    if (pool.length > 1) {
      const freshNewPool = pool.filter(c => Boolean(c.isNew));
      if (freshNewPool.length > 0) {
        pool = freshNewPool;
      }
    }

    // 5. Weighted draw: reduces probability of broad/repetitive sets (countries, cities, football clubs, NBA)
    return pickWeightedFromPool(pool, rng);
  }

  function createMatchState({ players, settings, roomCode = 'SOLO', mode = GAME_MODES.BOTS }) {
    const safeHearts = GAME_CONFIG.ALLOWED_HEARTS.includes(Number(settings?.startingHearts))
      ? Number(settings.startingHearts)
      : GAME_CONFIG.DEFAULT_HEARTS;
    const safeBufSec = GAME_CONFIG.ALLOWED_BUFFERS_SEC.includes(Number(settings?.safetyBufferSec))
      ? Number(settings.safetyBufferSec)
      : GAME_CONFIG.DEFAULT_SAFETY_BUFFER_MS / 1000;

    let selectedPacks = [THEME_PACKS.ALL];
    if (Array.isArray(settings?.selectedPacks) && settings.selectedPacks.length > 0) {
      selectedPacks = settings.selectedPacks.includes(THEME_PACKS.ALL)
        ? [THEME_PACKS.ALL]
        : [...new Set(settings.selectedPacks)];
    } else if (settings?.categoryGroup && settings.categoryGroup !== THEME_PACKS.ALL) {
      selectedPacks = [settings.categoryGroup];
    }

    return {
      roomCode,
      mode,
      phase: MATCH_PHASES.LOBBY,
      settings: {
        startingHearts: safeHearts,
        safetyBufferMs: safeBufSec * 1000,
        selectedPacks,
        categoryGroup: selectedPacks.length === 1 ? selectedPacks[0] : THEME_PACKS.ALL,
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
        heartProgress: 0,
        answersCount: 0,
        legendaryCount: 0,
        alive: true,
        tierWeights: p.tierWeights || null,
      })),
      round: 0,
      usedCategoryIds: [],
      recentCategoryIds: Array.isArray(settings?.recentCategoryIds)
        ? settings.recentCategoryIds.slice(-GAME_CONFIG.RECENT_CATEGORY_HISTORY_LIMIT)
        : [],
      usedTopicFamilies: Array.isArray(settings?.usedTopicFamilies)
        ? [...new Set(settings.usedTopicFamilies)]
        : [],
      lastCategoryPackId: null,
      categoryId: null,
      categoryPrompt: '',
      categoryIcon: '🐡',
      categoryGroup: '',
      usedAnswers: [],
      activePlayerIndex: 0,
      fuseDeadlineMs: 0,
      fuseTotalMs: 0,
      liveTyping: '',
      lastFeedback: null,
      lastRejected: null,
      lastBoom: null,
      rarestAnswer: null,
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
    const packFilter = (state.settings.selectedPacks && state.settings.selectedPacks.length > 0)
      ? state.settings.selectedPacks
      : state.settings.categoryGroup;
    const playable = getPlayableCategories(dbIndex, packFilter);
    const hasFresh = playable.some(c => !state.usedCategoryIds.includes(c.id));
    if (!hasFresh && playable.length > 0) {
      state.usedCategoryIds = state.categoryId ? [state.categoryId] : [];
    }
    const cat = pickCategory(
      dbIndex,
      packFilter,
      state.usedCategoryIds,
      rng,
      state.categoryId,
      state.recentCategoryIds,
      state.lastCategoryPackId,
      state.usedTopicFamilies
    );
    if (!cat) {
      throw new Error('Nessuna categoria pronta trovata nei pacchetti selezionati.');
    }
    state.round += 1;
    if (!state.usedCategoryIds.includes(cat.id)) {
      state.usedCategoryIds.push(cat.id);
    }
    if (!Array.isArray(state.usedTopicFamilies)) state.usedTopicFamilies = [];
    const pickedFamily = getCategoryTopicMeta(cat).family;
    if (pickedFamily && !state.usedTopicFamilies.includes(pickedFamily)) {
      state.usedTopicFamilies.push(pickedFamily);
    }
    if (!Array.isArray(state.recentCategoryIds)) state.recentCategoryIds = [];
    const existingRecentIdx = state.recentCategoryIds.indexOf(cat.id);
    if (existingRecentIdx >= 0) state.recentCategoryIds.splice(existingRecentIdx, 1);
    state.recentCategoryIds.push(cat.id);
    if (state.recentCategoryIds.length > GAME_CONFIG.RECENT_CATEGORY_HISTORY_LIMIT) {
      state.recentCategoryIds = state.recentCategoryIds.slice(-GAME_CONFIG.RECENT_CATEGORY_HISTORY_LIMIT);
    }
    state.lastCategoryPackId = cat.packId || cat.group;
    state.phase = MATCH_PHASES.PLAYING;
    state.categoryId = cat.id;
    state.categoryPrompt = cat.prompt;
    state.categoryIcon = cat.icon;
    state.categoryGroup = GAME_CONFIG.GROUP_LABELS[cat.packId || cat.group] || cat.group;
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
    if (answerInfo.tier === RARITY_TIERS.LEGGENDARIO) {
      player.legendaryCount += 1;
    }

    const threshold = GAME_CONFIG.HEART_BONUS_THRESHOLD_POINTS;
    let extraHeartsEarned = 0;
    if (threshold > 0) {
      player.heartProgress = (player.heartProgress || 0) + answerInfo.points;
      while (player.heartProgress >= threshold) {
        player.heartProgress -= threshold;
        player.hearts += 1;
        player.maxHearts = Math.max(player.maxHearts, player.hearts);
        extraHeartsEarned += 1;
      }
    }

    const pill = {
      canonical: answerInfo.canonical,
      canonicalNorm: answerInfo.canonicalNorm,
      tier: answerInfo.tier,
      points: answerInfo.points,
      playerName: player.name,
      playerId: player.id,
      override: isOverride,
      fuzzy: Boolean(answerInfo.fuzzy),
      extraHeart: extraHeartsEarned > 0,
      extraHeartsEarned,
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
            : `"${rawInput.trim()}" non è valida per questa categoria!`,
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

  function handlePlayerDisconnect(state, playerId, nowMs) {
    if (!state || state.phase === MATCH_PHASES.LOBBY || state.phase === MATCH_PHASES.FINISHED) {
      return { ok: false, changed: false, finished: state ? state.phase === MATCH_PHASES.FINISHED : false };
    }
    const idx = state.players.findIndex(pl => pl.id === playerId);
    if (idx === -1) return { ok: false, changed: false, finished: false };
    const p = state.players[idx];
    if (!p.alive && p.hearts === 0) {
      return { ok: true, changed: false, finished: false };
    }

    const wasActive = (state.activePlayerIndex === idx);
    p.alive = false;
    p.hearts = 0;

    if (wasActive) {
      state.liveTyping = '';
      state.lastRejected = null;
    }

    const alive = getAlivePlayers(state);
    if (alive.length <= 1) {
      const winner = alive[0] || [...state.players].sort((a, b) => b.points - a.points)[0];
      if (winner && alive.length === 1) {
        winner.points += GAME_CONFIG.SURVIVOR_BONUS_POINTS;
      }
      state.winnerId = winner ? winner.id : null;
      state.phase = MATCH_PHASES.FINISHED;
      state.lastFeedback = {
        type: 'BOOM',
        text: `${p.name} si è disconnesso!`,
        at: nowMs,
      };
      return { ok: true, changed: true, wasActive, finished: true };
    }

    if (wasActive) {
      state.activePlayerIndex = findNextAliveIndex(state, idx);
      state.fuseDeadlineMs = computeNextDeadline(nowMs, state.fuseDeadlineMs, state.settings.safetyBufferMs);
    }
    return { ok: true, changed: true, wasActive, finished: false };
  }

  function pickBotAnswer(dbIndex, state, bot, rng = Math.random) {
    const cat = dbIndex.indexById.get(state.categoryId);
    if (!cat) return null;
    const usedSet = new Set(state.usedAnswers.map(a => a.canonicalNorm));
    const weights = bot.tierWeights || GAME_CONFIG.DEFAULT_BOT_TIER_WEIGHTS;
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
    THEME_PACKS,
    CATEGORY_GROUPS,
    MATCH_PHASES,
    GAME_CONFIG,
    normalizeItalian,
    expandNormalizedVariants,
    levenshtein,
    collectCategories,
    createRegistry,
    registerPack,
    buildCategoryIndex,
    getPlayableCategories,
    getCategoryTopicMeta,
    validateAnswer,
    rollHiddenFuseMs,
    computeNextDeadline,
    generateRoomCode,
    pickCategory,
    createMatchState,
    getAlivePlayers,
    getActivePlayer,
    startCategoryRound,
    submitTurnAnswer,
    applyHostOverride,
    handleFuseExplosion,
    handlePlayerDisconnect,
    pickBotAnswer,
    getStandings,
  };
});
