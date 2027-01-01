param(
  [string]$ProjectDir = "C:\Users\lipovac.f\.gemini\antigravity\scratch\pesce-palla-party"
)

$ErrorActionPreference = "Stop"
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$Edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if (-not (Test-Path $Edge)) { throw "Edge not found at $Edge" }

function Get-FreePort {
  $tcp = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 0)
  $tcp.Start()
  $p = $tcp.LocalEndpoint.Port
  $tcp.Stop()
  return $p
}

$httpPort = Get-FreePort
$cdpPort  = Get-FreePort
$baseUrl  = "http://127.0.0.1:$httpPort/"

$tempDir = Join-Path $env:TEMP "puffer_step1_tests"
New-Item -ItemType Directory -Force -Path $tempDir | Out-Null

# Offline-safe mirror of index.html (only removes external unpkg PeerJS CDN tag for deterministic local runs)
$appOfflineHtml = ([System.IO.File]::ReadAllText((Join-Path $ProjectDir "index.html"))) -replace '<script[^>]+unpkg\.com/peerjs[^>]+></script>', '<!-- PeerJS CDN omitted in local headless test -->'
$appOfflineHtml = $appOfflineHtml -replace 'href="styles\.css([^"]*)"', 'href="/styles.css$1"'
$appOfflineHtml = $appOfflineHtml -replace 'src="(packs/|engine|pack_loader|net|app)([^"]+)"', 'src="/$1$2"'
[System.IO.File]::WriteAllText((Join-Path $tempDir "app_offline.html"), $appOfflineHtml, $Utf8NoBom)

$unitHtml = @'
<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <title>Step 1 Unit & Accuracy Test Suite</title>
  <script src="/packs/manifest.js"></script>
  <script src="/engine.js"></script>
  <script src="/pack_loader.js"></script>
</head>
<body>
<pre id="TEST_RESULT">RUNNING</pre>
<script>
(async function runAll() {
  const results = { passed: 0, failed: 0, checks: [] };
  function assert(cond, msg) {
    if (cond) {
      results.passed += 1;
      results.checks.push({ ok: true, msg });
    } else {
      results.failed += 1;
      results.checks.push({ ok: false, msg });
    }
  }

  try {
    const M = window.PUFFER_PACK_MANIFEST;
    const E = window.PufferEngine;
    const L = window.PufferPackLoader;
    const CFG = E.GAME_CONFIG;

    // 1. Manifest structure & 286-category exact counts (8 Theme Packs, GENERICO biggest with 58)
    assert(M && M.PACKS.length === 8, `Manifest has exactly 8 Theme Packs (got ${M && M.PACKS.length})`);
    assert(M.CATEGORIES.length === 286 && M.TOTAL_CATEGORIES === 286, `Manifest has exactly 286 categories (got ${M.CATEGORIES.length})`);
    assert(M.READY_CATEGORIES === 286, `All 286 categories READY (got ${M.READY_CATEGORIES})`);
    assert(M.ASSET_VERSION === '20261231-v15', `ASSET_VERSION is 20261231-v15 (got ${M.ASSET_VERSION})`);

    const expectedCounts = {
      GENERICO: 58, CINEMA: 40, GEOGRAFIA: 38, SPORT: 28, ANIMAZIONE: 25, CIBO: 35, MUSICA: 30, NATURA: 32
    };
    const actualCounts = {};
    const seenIds = new Set();
    const seenPrompts = new Set();
    const forbiddenRe = /\b(balcan\w*|isekai|seinen|josei|harem|ecchi|shojo)\b/i;
    let forbiddenHits = [];

    for (const cat of M.CATEGORIES) {
      actualCounts[cat.packId] = (actualCounts[cat.packId] || 0) + 1;
      assert(!seenIds.has(cat.id), `Unique category id: ${cat.id}`);
      seenIds.add(cat.id);
      const pNorm = E.normalizeItalian(cat.prompt);
      assert(pNorm.length >= 10, `Non-empty clear prompt for ${cat.id}`);
      assert(!seenPrompts.has(pNorm), `Unique prompt for ${cat.id}`);
      seenPrompts.add(pNorm);
      assert(Boolean(cat.dataSource && cat.icon), `Metadata complete for ${cat.id}`);
      if (forbiddenRe.test(cat.prompt) || forbiddenRe.test(cat.id)) {
        forbiddenHits.push(cat.id);
      }
    }
    for (const [pid, exp] of Object.entries(expectedCounts)) {
      assert(actualCounts[pid] === exp, `Pack ${pid} has exactly ${exp} categories (got ${actualCounts[pid]})`);
    }
    const maxOtherPack = Math.max(...Object.entries(actualCounts).filter(([k]) => k !== 'GENERICO').map(([, v]) => v));
    assert(actualCounts.GENERICO > maxOtherPack, `GENERICO (${actualCounts.GENERICO}) is strictly the biggest Theme Pack (next biggest: ${maxOtherPack})`);
    assert(forbiddenHits.length === 0, `Zero Balkan/niche-anime-subgenre categories (hits: ${forbiddenHits.join(',')})`);

    // GENERICO pack must include flagship "Name things in a XXX" & precise generic categories
    const genIds = M.CATEGORIES.filter(c => c.packId === 'GENERICO').map(c => c.id);
    for (const reqId of ['cose_in_aeroporto', 'ossa_corpo_umano', 'malattie_patologie', 'cose_in_giardino', 'cose_in_ospedale', 'cose_in_cucina', 'cose_in_spiaggia']) {
      assert(genIds.includes(reqId), `GENERICO pack includes ${reqId}`);
    }

    // Sport pack must contain both Calcio and NBA categories
    const sportIds = M.CATEGORIES.filter(c => c.packId === 'SPORT').map(c => c.id);
    assert(sportIds.includes('squadre_nba') && sportIds.includes('giocatori_nba') && sportIds.includes('squadre_serie_a'),
      'Sport pack mixes Calcio and NBA');

    // 2. Lazy-loading invariants before loading any pack
    const reg = L.getRegistry();
    assert(reg.loadedPacks.size === 0, 'Initial load has 0 packs loaded eagerly');
    assert(typeof window.PUFFER_CITY_PACKS === 'undefined', '1.94MB db_world_cities.js NOT loaded on startup');

    // Load GENERICO alone -> must NOT load GEOGRAFIA or db_world_cities.js
    await L.loadPacks(['GENERICO']);
    assert(L.isPackLoaded('GENERICO') && !L.isPackLoaded('GEOGRAFIA'), 'Loading GENERICO loads only GENERICO');
    assert(typeof window.PUFFER_CITY_PACKS === 'undefined', 'Loading GENERICO does NOT load db_world_cities.js');

    // Load CINEMA alone -> still must NOT load GEOGRAFIA or db_world_cities.js
    await L.loadPacks(['CINEMA']);
    assert(L.isPackLoaded('CINEMA') && !L.isPackLoaded('GEOGRAFIA'), 'Loading CINEMA loads only CINEMA');
    assert(typeof window.PUFFER_CITY_PACKS === 'undefined', 'Loading CINEMA does NOT load db_world_cities.js');

    // Concurrent load deduplication + idempotency
    const beforeSportTotal = reg.totalCanonical;
    await Promise.all([L.loadPack('SPORT'), L.loadPack('SPORT'), L.loadPack('SPORT')]);
    const sportScripts = document.querySelectorAll('script[data-puffer-pack-src="packs/pack_sport.js"]');
    assert(sportScripts.length === 1, `Concurrent loadPack deduplicates script tags (got ${sportScripts.length})`);
    assert(typeof M.ASSET_VERSION === 'string' && M.ASSET_VERSION.length >= 4, `Manifest exposes ASSET_VERSION (${M.ASSET_VERSION})`);
    assert(sportScripts[0].src.includes(`?v=${encodeURIComponent(M.ASSET_VERSION)}`), `Lazy-loaded script URL includes cache-busting ?v=${M.ASSET_VERSION} (got ${sportScripts[0].src})`);
    const afterSportTotal = reg.totalCanonical;
    assert(afterSportTotal > beforeSportTotal, 'SPORT entries registered');
    E.registerPack(reg, 'SPORT', window.PUFFER_PACKS.SPORT);
    assert(reg.totalCanonical === afterSportTotal, 'Idempotent double registerPack does not duplicate entries');

    // Load all 8 packs (including GEOGRAFIA + db_world_cities.js + db_geo_slices.js)
    await L.loadPacks(E.THEME_PACKS.ALL);
    assert(reg.loadedPacks.size === 8, `All 8 packs loaded cleanly (got ${reg.loadedPacks.size})`);
    assert(typeof window.PUFFER_CITY_PACKS === 'object' && window.PUFFER_CITY_PACKS !== null, 'GEOGRAFIA lazy-loaded db_world_cities.js & db_geo_slices.js');
    for (const sliceKey of ['citta_italiane', 'grandi_citta_mondo', 'citta_usa', 'citta_francia', 'citta_spagna', 'citta_germania', 'citta_regno_unito', 'citta_giappone', 'citta_sudamerica']) {
      assert(Boolean(window.PUFFER_CITY_PACKS[sliceKey]), `PUFFER_CITY_PACKS contains slice "${sliceKey}"`);
    }
    assert(reg.totalCanonical > 150000, `Exotic GeoNames answers loaded (${reg.totalCanonical} total canonicals)`);

    for (const [pid, exp] of Object.entries(expectedCounts)) {
      const playableInPack = E.getPlayableCategories(reg, [pid]);
      assert(playableInPack.length === exp, `Pack ${pid} has all ${exp}/${exp} playable categories (got ${playableInPack.length})`);
    }
    assert(E.getPlayableCategories(reg, E.THEME_PACKS.ALL).length === 286, 'All 286/286 categories are playable across all 8 packs');
    const newManifestCats = M.CATEGORIES.filter(c => c.isNew === true);
    assert(newManifestCats.length === 36, `Manifest marks exactly 36 new v15 categories (got ${newManifestCats.length})`);
    // Priority check: first 8 picks across ALL packs MUST come from the new v15 categories with zero duplicate ids/families
    const prioUsed = [];
    const prioFams = [];
    let prioPrevId = null;
    let prioPrevPack = null;
    for (let i = 0; i < 8; i++) {
      const picked = E.pickCategory(reg, E.THEME_PACKS.ALL, prioUsed, Math.random, prioPrevId, [], prioPrevPack, prioFams);
      assert(picked && picked.isNew === true, `v15 priority pick #${i + 1} selects a new category (got ${picked && picked.id})`);
      assert(!prioUsed.includes(picked.id), `v15 priority pick #${i + 1} does not repeat id (${picked.id})`);
      assert(picked.packId !== prioPrevPack, `v15 priority pick #${i + 1} alternates pack (prev=${prioPrevPack}, got=${picked.packId})`);
      const meta = E.getCategoryTopicMeta(picked);
      if (meta && meta.family) {
        assert(!prioFams.includes(meta.family), `v15 priority pick #${i + 1} respects topic family lock (${meta.family})`);
        prioFams.push(meta.family);
      }
      prioUsed.push(picked.id);
      prioPrevId = picked.id;
      prioPrevPack = picked.packId;
    }
    // Fallback check: once all isNew categories are marked used, pickCategory falls back smoothly to classic categories
    const allNewIds = newManifestCats.map(c => c.id);
    const fallbackPick = E.pickCategory(reg, E.THEME_PACKS.ALL, allNewIds, Math.random, null, [], null, []);
    assert(fallbackPick && !fallbackPick.isNew, `After all 36 isNew played, pickCategory falls back cleanly (got ${fallbackPick && fallbackPick.id})`);

    // 2b. Global data integrity audit across ALL 8 packs (+ strict collision/size checks on 4 GENERICO flagships)
    const flagshipGenIds = new Set(['cose_in_aeroporto', 'cose_in_giardino', 'ossa_corpo_umano', 'malattie_patologie']);
    const mojibakeRe = /Ã[\x80-\xBF]|Â[\x80-\xBF]|â€™|â€œ|â€\x9D|ï¿½|\uFFFD/;
    const qIdRe = /^Q\d+$/;
    for (const packObj of M.PACKS) {
      const rawCats = window.PUFFER_PACKS[packObj.id] || [];
      assert(rawCats.length === expectedCounts[packObj.id], `Raw pack ${packObj.id} has ${expectedCounts[packObj.id]} categories (got ${rawCats.length})`);
      for (const rawCat of rawCats) {
        const seenCanon = new Set();
        const seenTerms = new Map();
        const dupCanon = [];
        const aliasCollisions = [];
        const qHits = [];
        const mojiHits = [];
        const isFlagship = packObj.id === 'GENERICO' && flagshipGenIds.has(rawCat.id);
        for (const tk of ['comune', 'nonComune', 'raro', 'leggendario']) {
          const arr = rawCat.tiers[tk] || [];
          if (isFlagship) {
            assert(arr.length >= 20, `GENERICO/${rawCat.id}.${tk} richly populated (${arr.length} items)`);
          }
          for (const line of arr) {
            if (mojibakeRe.test(line)) mojiHits.push(line);
            const parts = line.split('|').map(x => x.trim()).filter(Boolean);
            const cn = E.normalizeItalian(parts[0]);
            if (seenCanon.has(cn)) dupCanon.push(`${parts[0]} (${tk})`);
            seenCanon.add(cn);
            for (const part of parts) {
              if (qIdRe.test(part)) qHits.push(part);
              if (isFlagship) {
                const pn = E.normalizeItalian(part);
                if (seenTerms.has(pn) && seenTerms.get(pn) !== cn) {
                  aliasCollisions.push(`${part} -> ${seenTerms.get(pn)} vs ${cn}`);
                }
                seenTerms.set(pn, cn);
              }
            }
          }
        }
        assert(qHits.length === 0, `Zero Q-IDs in ${packObj.id}/${rawCat.id} (hits: ${qHits.slice(0, 5).join(', ')})`);
        assert(mojiHits.length === 0, `Zero mojibake in ${packObj.id}/${rawCat.id} (hits: ${mojiHits.slice(0, 3).join(', ')})`);
        assert(dupCanon.length === 0, `Zero duplicate canonicals in ${packObj.id}/${rawCat.id} (dups: ${dupCanon.slice(0, 5).join(', ')})`);
        if (isFlagship) {
          assert(aliasCollisions.length === 0, `Zero alias collisions in GENERICO/${rawCat.id} (hits: ${aliasCollisions.join(', ')})`);
        }
        const indexedCat = reg.indexById.get(rawCat.id);
        assert(Boolean(indexedCat && indexedCat.canonicalCount >= CFG.MIN_PLAYABLE_ANSWERS),
          `${packObj.id}/${rawCat.id} meets MIN_PLAYABLE_ANSWERS (${indexedCat && indexedCat.canonicalCount})`);
      }
    }

    // 2b-bis. Adversarial cross-pack spot checks across ALL 8 packs
    const spotChecks = [
      // SPORT
      ['squadre_calcio', 'Borac Banja Luka'],
      ['giocatori_nba', 'LeBron James'],
      ['giocatori_nba', 'Nikola Jokic'],
      ['squadre_nba', 'Los Angeles Lakers'],
      ['tennisti_famosi', 'Jannik Sinner'],
      // ANIMAZIONE
      ['pokemon_gen1', 'Pikachu'],
      ['pokemon_tutti', 'Pikachu'],
      ['pokemon_tutti', 'Arceus'],
      ['campioni_lol', 'Ahri'],
      ['personaggi_dragon_ball', 'Goku'],
      ['personaggi_one_piece', 'Luffy'],
      // CINEMA
      ['film_horror', 'Shining'],
      ['film_horror', 'Suspiria'],
      ['film_tarantino', 'Pulp Fiction'],
      ['film_tarantino', 'True Romance'],
      ['serie_tv_italiane', 'Boris'],
      ['sitcom_famose', 'Friends'],
      // GEOGRAFIA
      ['grandi_citta_mondo', 'Sarajevo'],
      ['capitali_europa', 'Sarajevo'],
      ['citta_italiane', 'Morterone'],
      ['citta_usa', 'Austin'],
      ['citta_giappone', 'Tokyo'],
      ['regioni_italia', 'Lombardia'],
      // CIBO
      ['formati_pasta', 'Orecchiette'],
      ['pizze_classiche', 'Margherita'],
      ['formaggi_italiani', 'Parmigiano Reggiano'],
      ['cocktail_famosi', 'Negroni'],
      // MUSICA
      ['cantanti_italiani', 'Vasco Rossi'],
      ['compagnie_aeree', 'Ryanair'],
      ['compagnie_aeree', 'Pan Am'],
      ['marche_auto', 'Ferrari'],
      ['band_rock_pop', 'Queen'],
      // NATURA
      ['elementi_chimici', 'Oro'],
      ['elementi_chimici', 'Au'],
      ['elementi_chimici', 'Oganesson'],
      ['premi_nobel', 'Albert Einstein'],
      ['dei_mitologia_greca', 'Zeus'],
      // GENERICO
      ['cose_in_aeroporto', 'Skiddometer'],
      ['cose_in_ospedale', 'Stetoscopio'],
      ['parti_automobile', 'Albero a camme'],
      ['ossa_corpo_umano', 'Fabella'],
      ['muscoli_corpo_umano', 'Bicipite'],
      ['fobie_paure', 'Claustrofobia'],
    ];
    for (const [cid, ans] of spotChecks) {
      const scCat = reg.indexById.get(cid);
      const sr = scCat ? E.validateAnswer(scCat, new Set(), ans) : { ok: false, reason: 'MISSING_CAT' };
      assert(sr.ok === true, `Cross-pack spot check ${cid}: "${ans}" accepted (got ok=${sr.ok}, reason=${sr.reason})`);
    }
    const catElem = reg.indexById.get('elementi_chimici');
    const rElemTypo = E.validateAnswer(catElem, new Set(), 'Oganeson');
    assert(!rElemTypo.ok, 'elementi_chimici (allowFuzzy:false) rejects typo "Oganeson"');

    // 2c. Strict precision & rarity-order verification for GENERICO flagship categories
    const catAero = reg.indexById.get('cose_in_aeroporto');
    const catOssa = reg.indexById.get('ossa_corpo_umano');
    const catMal  = reg.indexById.get('malattie_patologie');
    const catGiar = reg.indexById.get('cose_in_giardino');

    const expectTier = (cat, input, tier) => {
      const r = E.validateAnswer(cat, new Set(), input);
      assert(r.ok && r.tier === tier, `${cat.id}: "${input}" accepted as ${tier} (got ok=${r.ok}, tier=${r.tier})`);
      return r;
    };

    // Airport rarity order + aliases + hyphen/plural + negatives (including short-alias traps)
    expectTier(catAero, 'Passaporto', E.RARITY_TIERS.COMUNE);
    expectTier(catAero, 'Valigia', E.RARITY_TIERS.COMUNE);
    expectTier(catAero, 'Bagaglio', E.RARITY_TIERS.COMUNE);
    expectTier(catAero, 'Bagagli', E.RARITY_TIERS.COMUNE);
    expectTier(catAero, 'Aerei', E.RARITY_TIERS.COMUNE);
    expectTier(catAero, 'Piloti', E.RARITY_TIERS.COMUNE);
    expectTier(catAero, 'Sala imbarchi', E.RARITY_TIERS.COMUNE);
    const rWifi = expectTier(catAero, 'WiFi', E.RARITY_TIERS.COMUNE);
    const rWifiDup = E.validateAnswer(catAero, new Set([rWifi.canonicalNorm]), 'Wi-Fi');
    assert(!rWifiDup.ok && rWifiDup.reason === 'DUPLICATE', 'cose_in_aeroporto rejects "Wi-Fi" as DUPLICATE after "WiFi"');
    expectTier(catAero, 'Checkin', E.RARITY_TIERS.COMUNE);
    expectTier(catAero, 'Finger', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catAero, 'Body scanner', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catAero, 'eGate', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catAero, 'Copilota', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catAero, 'Follow-me car', E.RARITY_TIERS.RARO);
    expectTier(catAero, 'Container ULD', E.RARITY_TIERS.RARO);
    expectTier(catAero, 'ULD', E.RARITY_TIERS.RARO);
    expectTier(catAero, 'ILS', E.RARITY_TIERS.RARO);
    expectTier(catAero, 'VOR', E.RARITY_TIERS.RARO);
    expectTier(catAero, 'NDB', E.RARITY_TIERS.RARO);
    expectTier(catAero, 'DME', E.RARITY_TIERS.RARO);
    expectTier(catAero, 'ATIS', E.RARITY_TIERS.RARO);
    expectTier(catAero, 'Biglietteria', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catAero, 'Noleggio auto', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catAero, 'Fusoliera', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catAero, 'Sistema VDGS', E.RARITY_TIERS.LEGGENDARIO);
    expectTier(catAero, 'VDGS', E.RARITY_TIERS.LEGGENDARIO);
    expectTier(catAero, 'EMAS', E.RARITY_TIERS.LEGGENDARIO);
    expectTier(catAero, 'ADS-B', E.RARITY_TIERS.LEGGENDARIO);
    expectTier(catAero, 'Eliporto', E.RARITY_TIERS.LEGGENDARIO);
    expectTier(catAero, 'Skiddometer', E.RARITY_TIERS.LEGGENDARIO);
    for (const bad of ['Sottomarino', 'Lavastoviglie', 'Trattore agricolo', 'Piscina olimpionica', 'Vasi', 'Par', 'Toro']) {
      const r = E.validateAnswer(catAero, new Set(), bad);
      assert(!r.ok && r.reason === 'INVALID', `cose_in_aeroporto rejects non-airport/trap "${bad}"`);
    }

    // Human bones rarity order + anatomical aliases + plurals + strict non-bone exclusions
    expectTier(catOssa, 'Femore', E.RARITY_TIERS.COMUNE);
    expectTier(catOssa, 'Femur', E.RARITY_TIERS.COMUNE);
    expectTier(catOssa, 'Osso del naso', E.RARITY_TIERS.COMUNE);
    expectTier(catOssa, 'Costole', E.RARITY_TIERS.COMUNE);
    expectTier(catOssa, 'Coste', E.RARITY_TIERS.COMUNE);
    const rRot = expectTier(catOssa, 'Rotula', E.RARITY_TIERS.COMUNE);
    const rPatDup = E.validateAnswer(catOssa, new Set([rRot.canonicalNorm]), 'Patella');
    assert(!rPatDup.ok && rPatDup.reason === 'DUPLICATE', 'ossa_corpo_umano rejects alias "Patella" as DUPLICATE after "Rotula"');
    const rPer = expectTier(catOssa, 'Perone', E.RARITY_TIERS.COMUNE);
    const rFibDup = E.validateAnswer(catOssa, new Set([rPer.canonicalNorm]), 'Fibula');
    assert(!rFibDup.ok && rFibDup.reason === 'DUPLICATE', 'ossa_corpo_umano rejects alias "Fibula" as DUPLICATE after "Perone"');
    expectTier(catOssa, 'Astragalo', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catOssa, 'Staffa', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catOssa, 'Ileo', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catOssa, 'Vertebre toraciche', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catOssa, 'Osso pisiforme', E.RARITY_TIERS.RARO);
    expectTier(catOssa, 'Sfenoide', E.RARITY_TIERS.RARO);
    expectTier(catOssa, 'Navicolare', E.RARITY_TIERS.RARO);
    expectTier(catOssa, 'Osso navicolare', E.RARITY_TIERS.RARO);
    expectTier(catOssa, 'C1', E.RARITY_TIERS.RARO);
    expectTier(catOssa, 'C2', E.RARITY_TIERS.RARO);
    expectTier(catOssa, 'Costole vere', E.RARITY_TIERS.RARO);
    expectTier(catOssa, 'Ossa sesamoidi', E.RARITY_TIERS.RARO);
    expectTier(catOssa, 'Fabella', E.RARITY_TIERS.LEGGENDARIO);
    expectTier(catOssa, 'Osso wormiano', E.RARITY_TIERS.LEGGENDARIO);
    expectTier(catOssa, 'Osso cuneiforme mediale', E.RARITY_TIERS.LEGGENDARIO);
    expectTier(catOssa, 'Cornetti nasali inferiori', E.RARITY_TIERS.LEGGENDARIO);
    expectTier(catOssa, 'C7', E.RARITY_TIERS.LEGGENDARIO);
    for (const nonBone of [
      'Dente', 'Denti', 'Molare', 'Molari', 'Osso molare', 'Cuore', 'Fegato', 'Polmone', 'Cervello',
      'Bicipite', 'Cartilagine', 'Cartilagini', 'Tendine', 'Unghia', 'Cranio', 'Teschio', 'Bacino'
    ]) {
      const r = E.validateAnswer(catOssa, new Set(), nonBone);
      assert(!r.ok && r.reason === 'INVALID', `ossa_corpo_umano rejects non-bone "${nonBone}"`);
    }

    // Illnesses rarity order + bare eponyms + hyphen-join + everyday diseases + strict non-disease exclusions
    expectTier(catMal, 'Influenza', E.RARITY_TIERS.COMUNE);
    expectTier(catMal, 'Diabete', E.RARITY_TIERS.COMUNE);
    expectTier(catMal, 'Covid19', E.RARITY_TIERS.COMUNE);
    expectTier(catMal, 'Colite', E.RARITY_TIERS.COMUNE);
    expectTier(catMal, 'Orticaria', E.RARITY_TIERS.COMUNE);
    expectTier(catMal, 'Rinite allergica', E.RARITY_TIERS.COMUNE);
    expectTier(catMal, 'Tachicardia', E.RARITY_TIERS.COMUNE);
    expectTier(catMal, 'Endometriosi', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catMal, 'Fibromialgia', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catMal, 'Crohn', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catMal, 'Hashimoto', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catMal, 'Sindrome dell\'ovaio policistico', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catMal, 'Corea di Huntington', E.RARITY_TIERS.RARO);
    expectTier(catMal, 'Huntington', E.RARITY_TIERS.RARO);
    expectTier(catMal, 'Sindrome di Marfan', E.RARITY_TIERS.RARO);
    expectTier(catMal, 'Tourette', E.RARITY_TIERS.RARO);
    expectTier(catMal, 'Guillain Barre', E.RARITY_TIERS.RARO);
    expectTier(catMal, 'Sjogren', E.RARITY_TIERS.RARO);
    expectTier(catMal, 'Munchausen', E.RARITY_TIERS.RARO);
    expectTier(catMal, 'Progeria', E.RARITY_TIERS.LEGGENDARIO);
    expectTier(catMal, 'Fibrodisplasia ossificante progressiva', E.RARITY_TIERS.LEGGENDARIO);
    expectTier(catMal, 'Sindrome di Brugada', E.RARITY_TIERS.LEGGENDARIO);
    expectTier(catMal, 'Brugada', E.RARITY_TIERS.LEGGENDARIO);
    expectTier(catMal, 'Peste bubbonica', E.RARITY_TIERS.COMUNE);
    expectTier(catMal, 'Cefalea a grappolo', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catMal, 'Sindrome di Stendhal', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catMal, 'Sindrome di Stoccolma', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catMal, 'Cotard', E.RARITY_TIERS.LEGGENDARIO);
    expectTier(catMal, 'Capgras', E.RARITY_TIERS.LEGGENDARIO);
    expectTier(catMal, 'Fregoli', E.RARITY_TIERS.LEGGENDARIO);
    for (const nonMal of ['Tachipirina', 'Aspirina', 'Antibiotico', 'Bisturi', 'Ospedale', 'Vaccino', 'Bell', 'Sweet', 'Hunter']) {
      const r = E.validateAnswer(catMal, new Set(), nonMal);
      assert(!r.ok && r.reason === 'INVALID', `malattie_patologie rejects non-disease/ambiguous "${nonMal}"`);
    }

    // Garden rarity order + everyday nouns/plurals + hyphen-join + trap exclusions ("Toro", "TNT")
    expectTier(catGiar, 'Erba', E.RARITY_TIERS.COMUNE);
    expectTier(catGiar, 'Pianta', E.RARITY_TIERS.COMUNE);
    expectTier(catGiar, 'Foglia', E.RARITY_TIERS.COMUNE);
    expectTier(catGiar, 'Ramo', E.RARITY_TIERS.COMUNE);
    expectTier(catGiar, 'Radice', E.RARITY_TIERS.COMUNE);
    expectTier(catGiar, 'Seme', E.RARITY_TIERS.COMUNE);
    expectTier(catGiar, 'Insetto', E.RARITY_TIERS.COMUNE);
    expectTier(catGiar, 'Piscina', E.RARITY_TIERS.COMUNE);
    expectTier(catGiar, 'Orto', E.RARITY_TIERS.COMUNE);
    expectTier(catGiar, 'Annaffiatoio', E.RARITY_TIERS.COMUNE);
    expectTier(catGiar, 'Decespugliatore', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catGiar, 'Compostiera', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catGiar, 'Spaventapasseri', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catGiar, 'Gnomo da giardino', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catGiar, 'Gnomo', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catGiar, 'Bonsai', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catGiar, 'Trampolino', E.RARITY_TIERS.NON_COMUNE);
    expectTier(catGiar, 'Arieggiatore', E.RARITY_TIERS.RARO);
    expectTier(catGiar, 'Poltiglia bordolese', E.RARITY_TIERS.RARO);
    expectTier(catGiar, 'Bucaneve', E.RARITY_TIERS.RARO);
    expectTier(catGiar, 'Shishi-odoshi', E.RARITY_TIERS.LEGGENDARIO);
    expectTier(catGiar, 'Biopiscina', E.RARITY_TIERS.LEGGENDARIO);
    expectTier(catGiar, 'Grelinette', E.RARITY_TIERS.LEGGENDARIO);
    for (const nonGiar of ['Passaporto', 'Semaforo', 'Forno a microonde', 'Stampante', 'Toro', 'TNT', 'Mucca', 'Squalo']) {
      const r = E.validateAnswer(catGiar, new Set(), nonGiar);
      assert(!r.ok && r.reason === 'INVALID', `cose_in_giardino rejects non-garden/trap "${nonGiar}"`);
    }

    // GENERICO single-pack isolation
    for (let i = 0; i < 40; i++) {
      const gc = E.pickCategory(reg, ['GENERICO'], []);
      assert(gc && gc.packId === 'GENERICO', 'Single-pack filter GENERICO strictly isolated');
    }

    // 3. Strict Prompt-Accuracy & Exotic Answers
    const catIt = reg.indexById.get('citta_italiane');
    const catWorld = reg.indexById.get('grandi_citta_mondo');
    // v6: Smart partial-word, Damerau-Levenshtein transposition, & phonetic matching
    const simpCat = reg.indexById.get('personaggi_simpson');
    assert(simpCat, 'personaggi_simpson exists');
    assert(E.validateAnswer(simpCat, new Set(), 'homer').ok, 'Simpsons accepts partial "homer"');
    assert(E.validateAnswer(simpCat, new Set(), 'hmoer').ok, 'Simpsons accepts transposed partial "hmoer"');
    assert(E.validateAnswer(simpCat, new Set(), 'bart').ok, 'Simpsons accepts partial "bart"');
    assert(E.validateAnswer(simpCat, new Set(), 'flanders').ok, 'Simpsons accepts partial "flanders"');
    assert(E.validateAnswer(simpCat, new Set(), 'burns').ok, 'Simpsons accepts partial "burns"');
    assert(E.validateAnswer(catWorld, new Set(), 'sarajeov').ok, 'World cities accepts transposed "sarajeov"');
    assert(E.validateAnswer(catWorld, new Set(), 'saraejvo').ok, 'World cities accepts transposed "saraejvo"');
    const catStati = reg.indexById.get('stati_mondo');
    const catCap = reg.indexById.get('capitali_mondo');
    const catCant = reg.indexById.get('cantanti_italiani');
    const catAnim = reg.indexById.get('animali');
    const catCalcio = reg.indexById.get('squadre_calcio');
    const catSuper = reg.indexById.get('supereroi_film_tv');
    const catVg = reg.indexById.get('videogiochi');
    const catAnime = reg.indexById.get('anime_manga');
    const catCibi = reg.indexById.get('cibi_italiani');
    const catBrand = reg.indexById.get('brand_marchi');

    // Exact accounting invariant: registry.totalCanonical === sum(cat.canonicalCount)
    const sumCanon = reg.list.reduce((acc, c) => acc + c.canonicalCount, 0);
    assert(reg.totalCanonical === sumCanon, `Accounting invariant: registry.totalCanonical (${reg.totalCanonical}) === sum(cat.canonicalCount) (${sumCanon})`);

    // Exotic valid answers (including parenthetical stripping & symmetrical connectors)
    assert(E.validateAnswer(catIt, new Set(), 'Civita di Bagnoregio').ok, 'Exotic IT city accepted');
    assert(E.validateAnswer(catIt, new Set(), "L'Aquila").ok, "Apostrophe IT city L'Aquila accepted");
    assert(E.validateAnswer(catWorld, new Set(), 'Reykjavik').ok, 'Exotic world city Reykjavik accepted');
    assert(E.validateAnswer(catWorld, new Set(), 'Ulaanbaatar').ok, 'Exotic world city Ulaanbaatar accepted');
    assert(E.validateAnswer(catWorld, new Set(), 'Ouagadougou').ok, 'Exotic world city Ouagadougou accepted');
    assert(E.validateAnswer(catWorld, new Set(), 'Alexandria').ok, 'World city Alexandria still accepted');
    assert(E.validateAnswer(catWorld, new Set(), "Alessandria d'Egitto").ok, "World city Alessandria d'Egitto still accepted");
    assert(E.validateAnswer(catWorld, new Set(), 'Victoria').ok, 'World city Victoria still accepted');
    assert(E.validateAnswer(catWorld, new Set(), 'Kempten').ok, 'Parenthetical world city Kempten (Allgäu) matches Kempten');
    assert(E.validateAnswer(catWorld, new Set(), 'Hennef').ok, 'Parenthetical world city Hennef (Sieg) matches Hennef');
    assert(E.validateAnswer(catSuper, new Set(), 'Morfeo').ok, 'Parenthetical Morfeo (Sandman) matches Morfeo');
    assert(E.validateAnswer(catSuper, new Set(), 'Scorpion').ok, 'Parenthetical Scorpion (Marvel) matches Scorpion');
    assert(E.validateAnswer(catVg, new Set(), 'Joker').ok, 'Parenthetical Joker (Persona 5) matches Joker');
    assert(E.validateAnswer(catAnime, new Set(), 'Holo').ok, 'Parenthetical Holo (Spice and Wolf) matches Holo');
    assert(E.validateAnswer(catAnime, new Set(), 'Musashi').ok, 'Parenthetical Musashi (Vagabond) matches Musashi');
    assert(E.validateAnswer(catCibi, new Set(), 'Cacio & Pepe').ok, 'Connector Cacio & Pepe matches Cacio e Pepe');
    assert(E.validateAnswer(catBrand, new Set(), 'Dolce e Gabbana').ok, 'Connector Dolce e Gabbana matches Dolce & Gabbana');
    assert(E.validateAnswer(catBrand, new Set(), 'Pull and Bear').ok, 'Connector Pull and Bear matches Pull&Bear');
    assert(E.validateAnswer(catStati, new Set(), 'Kiribati').ok, 'Exotic country Kiribati accepted');
    assert(E.validateAnswer(catStati, new Set(), 'Trinidad and Tobago').ok, 'English country Trinidad and Tobago accepted');
    assert(E.validateAnswer(catCant, new Set(), 'Iosonouncane').ok, 'Exotic Italian artist Iosonouncane accepted');
    assert(E.validateAnswer(catCant, new Set(), 'maneskin').ok, 'Accent-stripped Maneskin accepted');
    assert(E.validateAnswer(catAnim, new Set(), 'Tardigrado').ok, 'Exotic animal Tardigrado accepted');
    assert(E.validateAnswer(catAnim, new Set(), 'Il Leone').ok, 'Leading Italian article stripped accurately');

    // CRITICAL PROMPT ACCURACY: ALL major & curated Italian cities MUST be rejected on grandi_citta_mondo!
    for (const badCity of [
      'Roma', 'Rome', 'Milano', 'Milan', 'Napoli', 'Naples', 'Firenze', 'Florence', 'Venezia', 'Venice',
      'Torino', 'Bologna', 'Palermo', 'Alessandria', 'Padua', 'Treviso', 'Pavia', 'Viterbo', "L'Aquila",
      'Lodi', 'Mantua', 'Carrara', 'San Remo', 'Amalfi', 'Sorrento', 'Vittoria', 'Alba', 'Tivoli',
      'Aversa', 'Nola', 'Paola', 'Subiaco', 'Sabaudia', 'Palmanova', 'Londa'
    ]) {
      const r = E.validateAnswer(catWorld, new Set(), badCity);
      assert(!r.ok && r.reason === 'INVALID', `Prompt accuracy: Italian city "${badCity}" rejected on grandi_citta_mondo`);
    }

    // Foreign cities, countries, continents & GeoNames IT traps MUST be rejected on citta_italiane!
    for (const foreignCity of [
      'Parigi', 'Londra', 'Tokyo', 'New York', 'Berlino', 'Madrid', 'Mosca', 'Pechino', 'Atene', 'Vienna', 'Lisbona',
      'Washington', 'Europa', 'Marocco', 'San Marino', 'Porto', 'Anversa', 'Victoria', 'Vitoria', 'Vaticano', 'Monaco'
    ]) {
      const r = E.validateAnswer(catIt, new Set(), foreignCity);
      assert(!r.ok && r.reason === 'INVALID', `Prompt accuracy: non-Italian "${foreignCity}" rejected on citta_italiane`);
    }
    const rTypoFirenze = E.validateAnswer(catIt, new Set(), 'Firenza');
    assert(rTypoFirenze.ok && rTypoFirenze.fuzzy && rTypoFirenze.canonical === 'Firenze', 'Genuine 1-char typo "Firenza" -> "Firenze" still works');

    // Non-sovereign territories, continents & dissolved states MUST be rejected on stati_mondo!
    for (const nonCountry of ['Antarctica', 'Serbia and Montenegro', 'Netherlands Antilles', 'Bouvet Island', 'Heard Island and McDonald Islands', 'Svalbard and Jan Mayen', 'Gibraltar', 'Hong Kong', 'Puerto Rico', 'Greenland']) {
      const r = E.validateAnswer(catStati, new Set(), nonCountry);
      assert(!r.ok && r.reason === 'INVALID', `Prompt accuracy: non-country "${nonCountry}" rejected on stati_mondo`);
    }

    // Italian/English duplicate canonical prevention on stati_mondo & capitali_mondo
    for (const [itName, enName] of [
      ['Regno Unito', 'United Kingdom'], ['Stati Uniti', 'United States'], ['Corea del Sud', 'South Korea'],
      ['Emirati Arabi Uniti', 'United Arab Emirates'], ['Paesi Bassi', 'The Netherlands'],
      ['Città del Vaticano', 'Vatican'], ['Lettonia', 'Latvia'], ['Lituania', 'Lithuania'],
      ['Libano', 'Lebanon'], ['Slovacchia', 'Slovakia'], ['Macedonia del Nord', 'North Macedonia'],
      ['Maldive', 'Maldives'], ['Trinidad e Tobago', 'Trinidad and Tobago'], ['Bosnia ed Erzegovina', 'Bosnia and Herzegovina']
    ]) {
      const r1 = E.validateAnswer(catStati, new Set(), itName);
      assert(r1.ok, `stati_mondo accepts "${itName}"`);
      const r2 = E.validateAnswer(catStati, new Set([r1.canonicalNorm]), enName);
      assert(!r2.ok && r2.reason === 'DUPLICATE', `stati_mondo rejects "${enName}" as DUPLICATE after "${itName}"`);
    }
    for (const [itCap, enCap] of [
      ['Roma', 'Rome'], ['Algeri', 'Algiers'], ['Addis Abeba', 'Addis Ababa'],
      ['Lussemburgo', 'Luxembourg'], ['Mogadiscio', 'Mogadishu'], ['Damasco', 'Damascus'],
      ['Naypyidaw', 'Nay Pyi Taw'], ['Astana', 'Nur-Sultan'], ['Panama', 'Panama City'], ['Gibuti', 'Djibouti']
    ]) {
      const r1 = E.validateAnswer(catCap, new Set(), itCap);
      assert(r1.ok, `capitali_mondo accepts "${itCap}"`);
      const r2 = E.validateAnswer(catCap, new Set([r1.canonicalNorm]), enCap);
      assert(!r2.ok && r2.reason === 'DUPLICATE', `capitali_mondo rejects "${enCap}" as DUPLICATE after "${itCap}"`);
    }

    // Loader invalid-pack resolution invariant
    assert(L.resolveRequestedPackIds(['INVALID_PACK']).length === 0, 'Invalid pack ID does not silently download all 8 packs');

    // Back-to-back category repeat prevention across cycle reset on 2-category pack (SPORT)
    const cycleState = E.createMatchState({
      players: [{ id: 'a', name: 'A', isHost: true }, { id: 'b', name: 'B' }],
      settings: { startingHearts: 3, safetyBufferSec: 8, selectedPacks: ['SPORT'] },
      roomCode: 'CYC', mode: E.GAME_MODES.BOTS
    });
    let prevCatId = null;
    let backToBackRepeats = 0;
    for (let r = 0; r < 16; r++) {
      const c = E.startCategoryRound(cycleState, reg, 2000000 + r * 10000);
      if (prevCatId && c.id === prevCatId) backToBackRepeats += 1;
      prevCatId = c.id;
    }
    assert(backToBackRepeats === 0, `Zero back-to-back category repeats across 16 rounds on 2-category pack (got ${backToBackRepeats})`);

    // handlePlayerDisconnect invariants (3-player mid-turn advance + 2-player finish + FINISHED no-op)
    const dcState = E.createMatchState({
      players: [
        { id: 'h', name: 'Host', isHost: true },
        { id: 'g1', name: 'Guest1' },
        { id: 'g2', name: 'Guest2' },
      ],
      settings: { startingHearts: 3, safetyBufferSec: 8, selectedPacks: ['SPORT'] },
      roomCode: 'DC', mode: E.GAME_MODES.ONLINE
    });
    E.startCategoryRound(dcState, reg, 3000000);
    dcState.activePlayerIndex = 1; // Guest1's turn
    const dc1 = E.handlePlayerDisconnect(dcState, 'g1', 3001000);
    assert(dc1.ok && dc1.wasActive && !dc1.finished && dcState.activePlayerIndex === 2, 'Disconnect of active player advances turn to next alive player');
    const dc2 = E.handlePlayerDisconnect(dcState, 'g2', 3002000);
    assert(dc2.ok && dc2.finished && dcState.phase === E.MATCH_PHASES.FINISHED && dcState.winnerId === 'h', 'Disconnect leaving 1 survivor finishes match cleanly');
    const ptsAfterFinish = dcState.players[0].points;
    assert(ptsAfterFinish === CFG.SURVIVOR_BONUS_POINTS, 'Survivor bonus awarded on disconnect win');
    const dc3 = E.handlePlayerDisconnect(dcState, 'h', 3003000);
    assert(!dc3.changed && dcState.phase === E.MATCH_PHASES.FINISHED && dcState.players[0].points === ptsAfterFinish, 'Disconnect on FINISHED match is a safe no-op');

    // Duplicate detection across aliases
    const rRoma = E.validateAnswer(catIt, new Set(), 'Roma');
    assert(rRoma.ok, 'Roma accepted first time');
    const rRomeDup = E.validateAnswer(catIt, new Set([rRoma.canonicalNorm]), 'Rome');
    assert(!rRomeDup.ok && rRomeDup.reason === 'DUPLICATE', 'Alias "Rome" rejected as DUPLICATE after "Roma"');

    const rJuve = E.validateAnswer(catCalcio, new Set(), 'Juventus');
    assert(rJuve.ok, 'Juventus accepted');
    const rJuveDup = E.validateAnswer(catCalcio, new Set([rJuve.canonicalNorm]), 'juve');
    assert(!rJuveDup.ok && rJuveDup.reason === 'DUPLICATE', 'Alias "juve" rejected as DUPLICATE after "Juventus"');

    // Empty & punctuation-only inputs
    for (const empty of ['', '   ', '...', '!!!', '---']) {
      const r = E.validateAnswer(catIt, new Set(), empty);
      assert(!r.ok && r.reason === 'EMPTY', `Empty/punctuation "${empty}" rejected as EMPTY`);
    }

    // Synthetic accuracy tests: & <-> e/and, leading English "the ", allowFuzzy: false, MIN_PLAYABLE_ANSWERS gate
    const synthReg = E.createRegistry();
    E.registerPack(synthReg, 'TEST_PACK', [
      {
        id: 'strict_elements',
        group: 'TEST_PACK',
        prompt: 'Test strict',
        icon: '⚛️',
        allowFuzzy: false,
        tiers: {
          comune: ['Ferro', 'Oro', 'Argento', 'Rame', 'Sodio', 'Potassio', 'Ossigeno', 'Azoto', 'Carbonio', 'Elio', 'Neon', 'Zinco', 'Piombo', 'Stagno', 'Nichel'],
          nonComune: ['The Matrix', 'Tom & Jerry', 'Fast & Furious'],
          raro: [],
          leggendario: [],
        }
      },
      {
        id: 'too_small_category',
        group: 'TEST_PACK',
        prompt: 'Too small',
        icon: '❌',
        tiers: { comune: ['Uno', 'Due', 'Tre'], nonComune: [], raro: [], leggendario: [] }
      }
    ]);
    const strictCat = synthReg.indexById.get('strict_elements');
    assert(E.validateAnswer(strictCat, new Set(), 'Ossigeno').ok, 'Exact match on strict category');
    assert(!E.validateAnswer(strictCat, new Set(), 'Ossigeni').ok, 'allowFuzzy:false rejects 1-char typo');
    assert(E.validateAnswer(strictCat, new Set(), 'Matrix').ok, 'English "The Matrix" matches "Matrix"');
    assert(E.validateAnswer(strictCat, new Set(), 'The Matrix').ok, 'English "The Matrix" matches "The Matrix"');
    assert(E.validateAnswer(strictCat, new Set(), 'Tom e Jerry').ok, '"Tom & Jerry" matches "Tom e Jerry"');
    assert(E.validateAnswer(strictCat, new Set(), 'Tom and Jerry').ok, '"Tom & Jerry" matches "Tom and Jerry"');
    assert(E.validateAnswer(strictCat, new Set(), 'Fast and Furious').ok, '"Fast & Furious" matches "Fast and Furious"');

    // Playability gate
    let pickedSmall = false;
    for (let i = 0; i < 100; i++) {
      const picked = E.pickCategory(synthReg, ['TEST_PACK'], []);
      if (!picked || picked.id === 'too_small_category') pickedSmall = true;
    }
    assert(!pickedSmall, 'MIN_PLAYABLE_ANSWERS gate prevents unpopulated/tiny categories from being picked');

    // 4. Multi-pack isolation
    for (let i = 0; i < 60; i++) {
      const c = E.pickCategory(reg, ['SPORT'], []);
      assert(c && c.packId === 'SPORT', 'Single-pack filter SPORT strictly isolated');
    }
    for (let i = 0; i < 60; i++) {
      const c = E.pickCategory(reg, ['CINEMA', 'ANIMAZIONE'], []);
      assert(c && (c.packId === 'CINEMA' || c.packId === 'ANIMAZIONE'), 'Multi-pack filter CINEMA+ANIMAZIONE strictly isolated');
    }
    assert(E.pickCategory(synthReg, ['NON_EXISTENT_PACK'], []) === null, 'Unloaded/missing pack returns null instead of leaking wrong pack');

    // 5. Full match state machine & invariants
    const state = E.createMatchState({
      players: [
        { id: 'p1', name: 'Alice', emoji: '🐡', isHost: true },
        { id: 'p2', name: 'Bot1', emoji: '🍕', isBot: true, tierWeights: [40, 30, 20, 10] },
        { id: 'p3', name: 'Bot2', emoji: '👵', isBot: true, tierWeights: [20, 30, 30, 20] },
      ],
      settings: { startingHearts: 2, safetyBufferSec: 8, selectedPacks: ['GEOGRAFIA'] },
      roomCode: 'TEST',
      mode: E.GAME_MODES.BOTS,
    });
    const now0 = 1000000;
    const roundCat = E.startCategoryRound(state, reg, now0);
    assert(roundCat.packId === 'GEOGRAFIA', 'Match starts in selected pack GEOGRAFIA');

    const wrongTurn = E.submitTurnAnswer(state, reg, 'p2', 'Roma', now0 + 500);
    assert(!wrongTurn.ok && wrongTurn.reason === 'NOT_YOUR_TURN', 'Out-of-turn submission rejected');

    const badSub = E.submitTurnAnswer(state, reg, 'p1', 'ZzzNotARealPlace123', now0 + 600);
    assert(!badSub.ok && badSub.reason === 'INVALID' && state.lastRejected !== null, 'Invalid answer sets lastRejected');
    const ov = E.applyHostOverride(state, null, now0 + 700);
    assert(ov.ok && ov.pill.tier === CFG.HOST_OVERRIDE_TIER && ov.pill.points === CFG.RARITY_POINTS[CFG.HOST_OVERRIDE_TIER], 'Host override awards configured tier');
    // v8: 500-point extra heart bar awards +1 heart and resets remainder cleanly
    const hbState = E.createMatchState({
      players: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }],
      settings: { startingHearts: 3, safetyBufferSec: 8, selectedPacks: ['GENERICO'] },
      mode: E.GAME_MODES.BOTS,
    });
    hbState.phase = E.MATCH_PHASES.PLAYING;
    const hbStart = E.startCategoryRound(hbState, reg, 1000, () => 0);
    hbState.players[0].heartProgress = 450;
    const hbHit = E.submitTurnAnswer(hbState, reg, 'a', hbStart.byTier.LEGGENDARIO[0].canonical, 1500);
    assert(hbHit.ok && hbHit.pill.extraHeart === true, 'Crossing 500 pts sets extraHeart flag');
    assert(hbState.players[0].hearts === 4 && hbState.players[0].maxHearts === 4, 'Crossing 500 pts grants +1 heart and expands maxHearts');
    assert(hbState.players[0].heartProgress === 50, 'Heart progress bar resets with carried remainder (450 + 100 - 500 = 50)');
    // v12: Cross-match anti-repeat & pack rotation across 50 rounds (5 matches x 10 rounds)
    let sharedRecent = [];
    const seenAcrossMatches = new Set();
    let consecutiveSamePack = 0;
    for (let m = 0; m < 5; m++) {
      const mState = E.createMatchState({
        players: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }],
        settings: { startingHearts: 3, safetyBufferSec: 8, selectedPacks: [E.THEME_PACKS.ALL], recentCategoryIds: sharedRecent },
        mode: E.GAME_MODES.BOTS,
      });
      let prevPack = null;
      for (let r = 0; r < 10; r++) {
        const picked = E.startCategoryRound(mState, reg, 1000 + r * 100);
        seenAcrossMatches.add(picked.id);
        const curPack = picked.packId || picked.group;
        if (prevPack && curPack === prevPack) consecutiveSamePack++;
        prevPack = curPack;
      }
      sharedRecent = mState.recentCategoryIds;
    }
    assert(seenAcrossMatches.size === 50, `Cross-match anti-repeat: 50 unique prompts across 5 matches (got ${seenAcrossMatches.size})`);
    assert(consecutiveSamePack === 0, `Pack variety: 0 consecutive same-pack prompts when all packs active (got ${consecutiveSamePack})`);
    // v14: Session topic-family lock (never two similar large sets in one session) & reduced weight for broad sets
    let sessFams = [];
    const familyCounts = {};
    for (let m = 0; m < 4; m++) {
      const sState = E.createMatchState({
        players: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }],
        settings: { startingHearts: 3, safetyBufferSec: 8, selectedPacks: [E.THEME_PACKS.ALL], usedTopicFamilies: sessFams },
        mode: E.GAME_MODES.BOTS,
      });
      for (let r = 0; r < 8; r++) {
        const picked = E.startCategoryRound(sState, reg, 2000 + r * 100);
        const meta = E.getCategoryTopicMeta(picked);
        if (meta.family) familyCounts[meta.family] = (familyCounts[meta.family] || 0) + 1;
      }
      sessFams = sState.usedTopicFamilies;
    }
    const repeatedFamilies = Object.entries(familyCounts).filter(([, cnt]) => cnt > 1);
    assert(repeatedFamilies.length === 0, `Session topic-family lock: 0 repeated families across 32 rounds (got ${JSON.stringify(repeatedFamilies)})`);
    assert(E.getCategoryTopicMeta({ id: 'stati_mondo' }).weight === CFG.BROAD_FAMILY_PICK_WEIGHT, 'Broad country set uses reduced weight');
    assert(E.getCategoryTopicMeta({ id: 'nazionali_calcio' }).family === E.getCategoryTopicMeta({ id: 'squadre_serie_a' }).family, 'National teams & football clubs share football_clubs_nations family');

    let safety = 0;
    while (state.phase !== E.MATCH_PHASES.FINISHED && safety < 20) {
      safety += 1;
      const boom = E.handleFuseExplosion(state, now0 + safety * 30000);
      assert(boom.ok, `Explosion ${safety} handled`);
      if (state.phase === E.MATCH_PHASES.BOOM) {
        E.startCategoryRound(state, reg, now0 + safety * 30000 + 3000);
      }
    }
    assert(state.phase === E.MATCH_PHASES.FINISHED, 'Match reaches FINISHED cleanly');
    const standings = E.getStandings(state);
    assert(standings[0].id === state.winnerId, 'Winner is #1 in standings');
    assert(standings[0].points >= CFG.SURVIVOR_BONUS_POINTS, 'Winner received survivor bonus');
    for (const p of state.players) {
      assert(!Number.isNaN(p.points) && p.hearts >= 0 && p.hearts <= p.maxHearts && p.alive === (p.hearts > 0), `Player invariants intact for ${p.name}`);
    }

    // 5b. Explicit Legendary NO-HEAL test
    const nhState = E.createMatchState({
      players: [
        { id: 'p1', name: 'Hero', emoji: '🐡', isHost: true },
        { id: 'p2', name: 'Bot', emoji: '🤖', isBot: true },
      ],
      settings: { startingHearts: 3, safetyBufferSec: 8, selectedPacks: ['GENERICO'] },
      roomCode: 'NOHL',
      mode: E.GAME_MODES.BOTS,
    });
    nhState.players[0].hearts = 1;
    E.startCategoryRound(nhState, reg, 4000000);
    nhState.categoryId = 'cose_in_aeroporto';
    nhState.activePlayerIndex = 0;
    const nhRes = E.submitTurnAnswer(nhState, reg, 'p1', 'Skiddometer', 4000500);
    assert(nhRes.ok === true, 'Legendary NO-HEAL: Skiddometer accepted');
    assert(nhRes.pill.tier === E.RARITY_TIERS.LEGGENDARIO, `Legendary NO-HEAL: tier is LEGGENDARIO (got ${nhRes.pill.tier})`);
    assert(nhRes.pill.points === 100, `Legendary NO-HEAL: awards 100 points (got ${nhRes.pill.points})`);
    assert(nhState.players[0].legendaryCount === 1, 'Legendary NO-HEAL: legendaryCount incremented to 1');
    assert(nhState.players[0].hearts === 1, `Legendary NO-HEAL: hearts stayed at 1 (NO heal! got ${nhState.players[0].hearts})`);
    assert(!nhRes.pill.healed, 'Legendary NO-HEAL: pill.healed is absent/falsy');

    // 5c. 100 simulated bot matches across varied pack subsets (monotonic non-increasing hearts invariant)
    const packSubsets = [
      E.THEME_PACKS.ALL,
      ['GENERICO'], ['CINEMA'], ['GEOGRAFIA'], ['SPORT'],
      ['ANIMAZIONE'], ['CIBO'], ['MUSICA'], ['NATURA'],
      ['SPORT', 'ANIMAZIONE'], ['CINEMA', 'MUSICA', 'CIBO'], ['GENERICO', 'NATURA', 'GEOGRAFIA'],
    ];
    let simMatchesOk = 0;
    for (let mi = 0; mi < 100; mi++) {
      const subset = packSubsets[mi % packSubsets.length];
      const startH = 2 + (mi % 3); // 2..4 hearts
      const ms = E.createMatchState({
        players: [
          { id: 'b1', name: 'Bot1', isHost: true, isBot: true, tierWeights: [40, 30, 20, 10] },
          { id: 'b2', name: 'Bot2', isBot: true, tierWeights: [25, 30, 25, 20] },
          { id: 'b3', name: 'Bot3', isBot: true, tierWeights: [10, 20, 30, 40] },
        ],
        settings: { startingHearts: startH, safetyBufferSec: 6, selectedPacks: subset },
        roomCode: 'S' + String(mi).padStart(3, '0'),
        mode: E.GAME_MODES.BOTS,
      });
      const prevHearts = ms.players.map(p => p.hearts);
      let t = 5000000 + mi * 200000;
      E.startCategoryRound(ms, reg, t);
      let steps = 0;
      while (ms.phase !== E.MATCH_PHASES.FINISHED && steps < 60) {
        steps += 1;
        t += 1500;
        const active = ms.players[ms.activePlayerIndex];
        if (active && ms.phase === E.MATCH_PHASES.PLAYING) {
          const pick = E.pickBotAnswer(reg, ms, active);
          if (pick && steps % 3 !== 0) {
            const sr = E.submitTurnAnswer(ms, reg, active.id, pick, t);
            if (sr.ok && sr.pill.tier === E.RARITY_TIERS.LEGGENDARIO) {
              assert(!sr.pill.healed, `Sim match ${mi}: Legendary answer never heals`);
            }
          } else {
            E.handleFuseExplosion(ms, t + 15000);
          }
        }
        if (ms.phase === E.MATCH_PHASES.BOOM) {
          t += 3000;
          E.startCategoryRound(ms, reg, t);
        }
        for (let pi = 0; pi < ms.players.length; pi++) {
          const p = ms.players[pi];
          assert(!Number.isNaN(p.points) && p.hearts >= 0 && p.hearts <= p.maxHearts, `Sim match ${mi}: valid bounds for ${p.name}`);
          assert(p.heartProgress >= 0 && p.heartProgress < CFG.HEART_BONUS_THRESHOLD_POINTS, `Sim match ${mi}: heartProgress bounded for ${p.name} (${p.heartProgress})`);
          const maxAllowedHearts = prevHearts[pi] + Math.floor(p.points / CFG.HEART_BONUS_THRESHOLD_POINTS);
          assert(p.hearts <= maxAllowedHearts, `Sim match ${mi}: hearts only rise via 500pt bonus for ${p.name} (${prevHearts[pi]} -> ${p.hearts}, pts=${p.points})`);
          prevHearts[pi] = p.hearts;
        }
      }
      if (ms.phase === E.MATCH_PHASES.FINISHED && ms.winnerId) simMatchesOk += 1;
    }
    assert(simMatchesOk === 100, `All 100 simulated bot matches finished cleanly (got ${simMatchesOk}/100)`);
  } catch (err) {
    results.failed += 1;
    results.checks.push({ ok: false, msg: 'UNCAUGHT: ' + (err && err.stack ? err.stack : String(err)) });
  }

  document.getElementById('TEST_RESULT').textContent = JSON.stringify({
    passed: results.passed,
    failed: results.failed,
    failures: results.checks.filter(x => !x.ok)
  }, null, 2);
})();
</script>
</body>
</html>
'@
[System.IO.File]::WriteAllText((Join-Path $tempDir "unit.html"), $unitHtml, $Utf8NoBom)

# Start background HTTP static server with clean listener handle for instant shutdown
$listener = [System.Net.HttpListener]::new()
$listener.Prefixes.Add("http://127.0.0.1:$httpPort/")
$listener.Start()

$rs = [runspacefactory]::CreateRunspace()
$rs.Open()
$ps = [powershell]::Create()
$ps.Runspace = $rs
[void]$ps.AddScript({
  param($listener, $projectDir, $tempDir)
  $mime = @{
    '.html' = 'text/html; charset=utf-8'
    '.css'  = 'text/css; charset=utf-8'
    '.js'   = 'application/javascript; charset=utf-8'
    '.json' = 'application/json; charset=utf-8'
    '.png'  = 'image/png'
    '.svg'  = 'image/svg+xml'
  }
  try {
    while ($listener.IsListening) {
      $ctx = $listener.GetContext()
      $path = $ctx.Request.Url.AbsolutePath
      if ($path -eq '/') { $path = '/index.html' }
      # Optional test hooks for slow pack load & 404 retry simulation
      if ($path -eq '/packs/pack_cinema.js' -and $ctx.Request.Url.Query -notmatch 'fast=1') {
        # Small delay when testing async goHome cancellation in CDP
        Start-Sleep -Milliseconds 250
      }
      $filePath = if ($path.StartsWith('/__test__/')) {
        Join-Path $tempDir ($path.Substring(10) -replace '/', '\')
      } else {
        Join-Path $projectDir ($path.TrimStart('/') -replace '/', '\')
      }
      if (Test-Path $filePath -PathType Leaf) {
        $ext = [System.IO.Path]::GetExtension($filePath).ToLowerInvariant()
        $ctx.Response.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { 'application/octet-stream' }
        $bytes = [System.IO.File]::ReadAllBytes($filePath)
        $ctx.Response.ContentLength64 = $bytes.Length
        $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
      } else {
        $ctx.Response.StatusCode = 404
      }
      $ctx.Response.Close()
    }
  } catch {}
}).AddArgument($listener).AddArgument($ProjectDir).AddArgument($tempDir)
$httpHandle = $ps.BeginInvoke()

Start-Sleep -Milliseconds 250

# Helper for CDP JSON-RPC over WebSocket
$script:cdpId = 0
function Send-Cdp($ws, [string]$method, [hashtable]$params = @{}) {
  $script:cdpId += 1
  $reqId = $script:cdpId
  $payload = @{ id = $reqId; method = $method; params = $params } | ConvertTo-Json -Depth 10 -Compress
  $sendBytes = [System.Text.Encoding]::UTF8.GetBytes($payload)
  $ws.SendAsync([System.ArraySegment[byte]]::new($sendBytes), [System.Net.WebSockets.WebSocketMessageType]::Text, $true, [System.Threading.CancellationToken]::None).GetAwaiter().GetResult()

  $buf = New-Object byte[] 65536
  while ($true) {
    $ms = New-Object System.IO.MemoryStream
    do {
      $seg = [System.ArraySegment[byte]]::new($buf)
      $res = $ws.ReceiveAsync($seg, [System.Threading.CancellationToken]::None).GetAwaiter().GetResult()
      $ms.Write($buf, 0, $res.Count)
    } while (-not $res.EndOfMessage)
    $txt = [System.Text.Encoding]::UTF8.GetString($ms.ToArray())
    $ms.Dispose()
    $msg = $txt | ConvertFrom-Json
    if ($msg.PSObject.Properties['id'] -and $msg.id -eq $reqId) {
      if ($msg.PSObject.Properties['error'] -and $msg.error) {
        throw "CDP error on ${method}: $($msg.error | ConvertTo-Json -Compress)"
      }
      return $msg.result
    }
  }
}

$edgeProc = $null
$ws = $null
try {
  $prof1 = Join-Path $tempDir "edge_prof_unit"
  $prof2 = Join-Path $tempDir "edge_prof_cdp"

  Write-Host "=== 1. Running Engine, Manifest, Lazy-Loader & Prompt-Accuracy Tests ==="
  $prevEap = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    $unitDump = & $Edge --headless=new --disable-gpu --no-sandbox --user-data-dir="$prof1" --virtual-time-budget=20000 --dump-dom "${baseUrl}__test__/unit.html" 2>&1 | Out-String
  } finally {
    $ErrorActionPreference = $prevEap
  }
  if ($unitDump -notmatch '<pre id="TEST_RESULT">([\s\S]*?)</pre>') {
    throw "Unit test harness did not produce TEST_RESULT"
  }
  $unitJson = [System.Net.WebUtility]::HtmlDecode($matches[1])
  Write-Host $unitJson
  $unitObj = $unitJson | ConvertFrom-Json

  Write-Host "`n=== 2. Running Multi-Viewport Responsive & UI E2E Gate via Edge CDP (320px..1280px) ==="
  $edgeProc = Start-Process -FilePath $Edge -ArgumentList @(
    "--headless=new", "--disable-gpu", "--no-sandbox",
    "--no-first-run", "--no-default-browser-check", "--disable-features=msImplicitSignIn",
    "--remote-debugging-port=$cdpPort",
    "--user-data-dir=`"$prof2`"",
    "${baseUrl}__test__/app_offline.html"
  ) -PassThru

  # Wait for CDP /json endpoint pointing to our local test page
  $targetWsUrl = $null
  for ($i = 0; $i -lt 40; $i++) {
    Start-Sleep -Milliseconds 150
    try {
      $pages = Invoke-RestMethod -Uri "http://127.0.0.1:$cdpPort/json" -TimeoutSec 2
      $page = $pages | Where-Object { $_.type -eq 'page' -and $_.url -like "http://127.0.0.1:$httpPort/*" } | Select-Object -First 1
      if ($page -and $page.webSocketDebuggerUrl) {
        $targetWsUrl = $page.webSocketDebuggerUrl
        break
      }
    } catch {}
  }
  if (-not $targetWsUrl) { throw "Could not connect to Edge CDP test page on port $cdpPort" }

  $ws = [System.Net.WebSockets.ClientWebSocket]::new()
  $ws.ConnectAsync([Uri]$targetWsUrl, [System.Threading.CancellationToken]::None).GetAwaiter().GetResult()
  [void](Send-Cdp $ws "Page.enable")
  [void](Send-Cdp $ws "Runtime.enable")
  # Wait for app init (pack-grid populated with all 8 packs)
  for ($i = 0; $i -lt 30; $i++) {
    $ready = (Send-Cdp $ws "Runtime.evaluate" @{ expression = "document.querySelectorAll('#pack-grid .pack-chip').length === 8"; returnByValue = $true }).result.value
    if ($ready -eq $true) { break }
    Start-Sleep -Milliseconds 100
  }

  # Audit function injected once into the live page
  $auditSetupJs = @'
window.__pufferAudit = function(label) {
  const w = window.innerWidth;
  const docSw = document.documentElement.scrollWidth;
  const docCw = document.documentElement.clientWidth;
  const bodySw = document.body.scrollWidth;
  const offenders = [];
  const nodes = document.querySelectorAll('header, main, section:not(.hidden) *, #catalog-modal:not(.hidden) *');
  for (const el of nodes) {
    if (el.closest('.hidden') || el.closest('#bubbles-bg') || el.closest('#fx-layer') || el.closest('#puffer-actor') || el.closest('#players-ring')) continue;
    const st = window.getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.right > w + 2 || r.left < -2) {
      offenders.push(`${el.tagName}#${el.id}.${el.className} [${Math.round(r.left)}..${Math.round(r.right)}]`);
      if (offenders.length >= 6) break;
    }
  }
  return { label, innerWidth: w, docSw, docCw, bodySw, offenders };
};
window.__pufferErrors = [];
window.addEventListener('error', e => window.__pufferErrors.push(e.message));
window.addEventListener('unhandledrejection', e => window.__pufferErrors.push(String(e.reason)));
true;
'@
  [void](Send-Cdp $ws "Runtime.evaluate" @{ expression = $auditSetupJs; returnByValue = $true })

  $vpPassed = 0
  $vpFailed = 0
  $vpFailures = New-Object System.Collections.Generic.List[string]
  function Assert-Vp([bool]$cond, [string]$msg) {
    if ($cond) { $script:vpPassed += 1 }
    else { $script:vpFailed += 1; $script:vpFailures.Add($msg) }
  }

  # Assert #set-leg-heal removed & #db-stats-badge reflects 250 ready categories
  $healDomCheck = (Send-Cdp $ws "Runtime.evaluate" @{ expression = @"
(() => ({
  legHealMissing: document.getElementById('set-leg-heal') === null,
  statsBadge: (document.getElementById('db-stats-badge')?.textContent || '').trim(),
  assetVersion: window.PUFFER_PACK_MANIFEST?.ASSET_VERSION || '',
  readyCount: window.PUFFER_PACK_MANIFEST?.READY_CATEGORIES || 0
}))()
"@; returnByValue = $true }).result.value
  Assert-Vp ($healDomCheck.legHealMissing -eq $true) "DOM check: #set-leg-heal checkbox removed"
  Assert-Vp ($healDomCheck.readyCount -eq 286) "DOM check: READY_CATEGORIES === 286 (got $($healDomCheck.readyCount))"
  Assert-Vp ($healDomCheck.statsBadge -match '286') "DOM check: #db-stats-badge mentions 286 (got '$($healDomCheck.statsBadge)')"
  Assert-Vp ($healDomCheck.assetVersion -eq '20261231-v15') "DOM check: ASSET_VERSION === 20261231-v15 (got '$($healDomCheck.assetVersion)')"
  $overrideAbsent = (Send-Cdp $ws "Runtime.evaluate" @{ expression = "document.getElementById('host-override-btn') === null"; returnByValue = $true }).result.value
  Assert-Vp ($overrideAbsent -eq $true) "DOM check: #host-override-btn removed"

  $widths = @(320, 360, 375, 390, 414, 768, 1280)
  foreach ($w in $widths) {
    [void](Send-Cdp $ws "Emulation.setDeviceMetricsOverride" @{
      width = $w; height = 844; deviceScaleFactor = 2; mobile = ($w -le 500)
    })
    Start-Sleep -Milliseconds 60

    # Lobby check
    $resLobby = (Send-Cdp $ws "Runtime.evaluate" @{ expression = "window.__pufferAudit('Lobby')"; returnByValue = $true }).result.value
    Assert-Vp ($resLobby.docSw -le $resLobby.docCw + 1 -and $resLobby.bodySw -le $w + 1 -and $resLobby.offenders.Count -eq 0) `
      "[${w}px Lobby] sw=$($resLobby.docSw) cw=$($resLobby.docCw) bodySw=$($resLobby.bodySw) offenders=$($resLobby.offenders -join '; ')"

    # Capture 360px full-page Lobby screenshot & check ALL 8 pack chips are NOT ellipsized!
    if ($w -eq 360) {
      $allChipsFit = (Send-Cdp $ws "Runtime.evaluate" @{ expression = @'
(() => {
  const chips = [...document.querySelectorAll('#pack-grid .pack-chip')];
  const truncated = [];
  for (const ch of chips) {
    const el = ch.querySelector('.pack-chip-name');
    if (el.scrollWidth > el.clientWidth + 1) {
      truncated.push(`${ch.dataset.packId}:"${el.textContent}"(${el.scrollWidth}>${el.clientWidth})`);
    }
  }
  const genRect = chips.find(c => c.dataset.packId === 'GENERICO')?.getBoundingClientRect();
  const natChip = chips.find(c => c.dataset.packId === 'NATURA');
  const natRect = natChip?.getBoundingClientRect();
  return {
    count: chips.length,
    truncated,
    genFullWidth: genRect && natRect ? Math.abs(genRect.width - natRect.width) <= 2 : false,
    natHasFullClass: Boolean(natChip && natChip.classList.contains('pack-chip-full'))
  };
})()
'@; returnByValue = $true }).result.value
      Assert-Vp ($allChipsFit -and $allChipsFit.count -eq 8 -and $allChipsFit.truncated.Count -eq 0) "[360px Lobby] All 8 pack chips fit without truncation (truncated: $($allChipsFit.truncated -join ', '))"
      Assert-Vp ($allChipsFit -and $allChipsFit.genFullWidth -eq $true -and $allChipsFit.natHasFullClass -eq $true) "[360px Lobby] GENERICO mega-chip and trailing NATURA chip both span full width via explicit JS class (no :has() dependency)"

      $shot = Send-Cdp $ws "Page.captureScreenshot" @{ format = "png"; captureBeyondViewport = $true }
      $shotPath = Join-Path $tempDir "lobby_fixed_360_cdp.png"
      [System.IO.File]::WriteAllBytes($shotPath, [Convert]::FromBase64String($shot.data))
      Write-Host "Captured 360px Full Lobby screenshot: $shotPath"
    }

    # Open 286-Category Catalog Modal & verify search (NBA + aeroporto/osso) + zero overflow
    $catRes = (Send-Cdp $ws "Runtime.evaluate" @{ expression = @"
(() => {
  document.getElementById('open-catalog-btn').click();
  const totalRows = document.querySelectorAll('#catalog-list .catalog-row').length;
  const audit = window.__pufferAudit('CatalogModal');
  const search = document.getElementById('catalog-search');
  search.value = 'NBA';
  search.dispatchEvent(new Event('input'));
  const nbaRows = document.querySelectorAll('#catalog-list .catalog-row').length;
  search.value = 'aeroporto';
  search.dispatchEvent(new Event('input'));
  const aeroRows = document.querySelectorAll('#catalog-list .catalog-row').length;
  search.value = '';
  search.dispatchEvent(new Event('input'));
  return { totalRows, nbaRows, aeroRows, audit };
})()
"@; returnByValue = $true }).result.value

    if ($w -eq 360) {
      $shotCat = Send-Cdp $ws "Page.captureScreenshot" @{ format = "png" }
      $shotCatPath = Join-Path $tempDir "catalog_360_cdp.png"
      [System.IO.File]::WriteAllBytes($shotCatPath, [Convert]::FromBase64String($shotCat.data))
      Write-Host "Captured 360px Catalog screenshot: $shotCatPath"
    }

    [void](Send-Cdp $ws "Runtime.evaluate" @{ expression = "document.getElementById('close-catalog-btn').click(); true;"; returnByValue = $true })

    Assert-Vp ($catRes.totalRows -eq 286) "[${w}px Catalog] expected 286 rows, got $($catRes.totalRows)"
    Assert-Vp ($catRes.nbaRows -ge 3) "[${w}px Catalog] search NBA expected >=3 rows, got $($catRes.nbaRows)"
    Assert-Vp ($catRes.aeroRows -ge 2) "[${w}px Catalog] search aeroporto expected >=2 rows, got $($catRes.aeroRows)"
    Assert-Vp ($catRes.audit.docSw -le $catRes.audit.docCw + 1 -and $catRes.audit.offenders.Count -eq 0) `
      "[${w}px CatalogModal] sw=$($catRes.audit.docSw) cw=$($catRes.audit.docCw) offenders=$($catRes.audit.offenders -join '; ')"

    # Waiting Room (Pass-the-Phone)
    $waitAudit = (Send-Cdp $ws "Runtime.evaluate" @{ expression = @"
(() => {
  document.getElementById('pass-phone-btn').click();
  const audit = window.__pufferAudit('WaitingRoom');
  document.getElementById('leave-btn').click();
  return audit;
})()
"@; returnByValue = $true }).result.value
    Assert-Vp ($waitAudit.docSw -le $waitAudit.docCw + 1 -and $waitAudit.offenders.Count -eq 0) `
      "[${w}px WaitingRoom] sw=$($waitAudit.docSw) cw=$($waitAudit.docCw) offenders=$($waitAudit.offenders -join '; ')"
  }

  # Async cancellation race test: click Play vs Bots on slow CINEMA pack, immediately click brand-home -> must NOT hijack to ghost Arena!
  [void](Send-Cdp $ws "Emulation.setDeviceMetricsOverride" @{ width = 360; height = 844; deviceScaleFactor = 2; mobile = $true })
  $cancelRace = (Send-Cdp $ws "Runtime.evaluate" @{ expression = @"
(async () => {
  const chips = [...document.querySelectorAll('#pack-grid .pack-chip')];
  for (const ch of chips) {
    if (ch.dataset.packId !== 'CINEMA' && ch.classList.contains('selected')) ch.click();
  }
  document.getElementById('play-bots-btn').click();
  await new Promise(r => setTimeout(r, 60));
  document.getElementById('brand-home').click();
  await new Promise(r => setTimeout(r, 450));
  return {
    stayedOnLobby: !document.getElementById('lobby-screen').classList.contains('hidden'),
    arenaHidden: document.getElementById('arena-screen').classList.contains('hidden')
  };
})()
"@; awaitPromise = $true; returnByValue = $true }).result.value
  Assert-Vp ($cancelRace.stayedOnLobby -eq $true -and $cancelRace.arenaHidden -eq $true) "Async race guard: goHome() during pack download cancels launch cleanly"

  # Lazy-load UI E2E: Select ONLY GENERICO, verify invariant (cannot deselect last pack), click Play vs Bots, verify Arena at 320/360/390/1280
  $lazyStart = (Send-Cdp $ws "Runtime.evaluate" @{ expression = @"
(async () => {
  document.getElementById('packs-select-all-btn').click();
  const chips = [...document.querySelectorAll('#pack-grid .pack-chip')];
  for (const ch of chips) {
    if (ch.dataset.packId !== 'GENERICO' && ch.classList.contains('selected')) ch.click();
  }
  const genChip = document.querySelector('#pack-grid .pack-chip[data-pack-id="GENERICO"]');
  genChip.click();
  const stayedSelected = genChip.classList.contains('selected');
  document.getElementById('play-bots-btn').click();
  for (let i = 0; i < 40; i++) {
    if (!document.getElementById('arena-screen').classList.contains('hidden')) break;
    await new Promise(r => setTimeout(r, 50));
  }
  return {
    chipCount: chips.length,
    stayedSelected,
    arenaOpen: !document.getElementById('arena-screen').classList.contains('hidden'),
    genericoLoaded: window.PufferPackLoader.isPackLoaded('GENERICO'),
    geoLoaded: window.PufferPackLoader.isPackLoaded('GEOGRAFIA'),
    catMeta: document.getElementById('cat-meta').textContent
  };
})()
"@; awaitPromise = $true; returnByValue = $true }).result.value

  Assert-Vp ($lazyStart.chipCount -eq 8) "Lobby renders 8 pack chips (got $($lazyStart.chipCount))"
  Assert-Vp ($lazyStart.stayedSelected -eq $true) "Invariant: cannot deselect last active Theme Pack"
  Assert-Vp ($lazyStart.arenaOpen -eq $true) "Arena opens after lazy pack loading"
  Assert-Vp ($lazyStart.genericoLoaded -eq $true) "GENERICO pack lazy-loaded on demand"
  Assert-Vp ($lazyStart.geoLoaded -eq $false) "GEOGRAFIA pack (1.94MB) NOT loaded when only GENERICO selected"

  foreach ($aw in @(320, 360, 390, 1280)) {
    [void](Send-Cdp $ws "Emulation.setDeviceMetricsOverride" @{ width = $aw; height = 844; deviceScaleFactor = 2; mobile = ($aw -le 500) })
    Start-Sleep -Milliseconds 50
    $arenaAudit = (Send-Cdp $ws "Runtime.evaluate" @{ expression = "window.__pufferAudit('Arena')"; returnByValue = $true }).result.value
    Assert-Vp ($arenaAudit.docSw -le $arenaAudit.docCw + 1 -and $arenaAudit.offenders.Count -eq 0) `
      "[${aw}px Arena] sw=$($arenaAudit.docSw) cw=$($arenaAudit.docCw) offenders=$($arenaAudit.offenders -join '; ')"
    if ($aw -eq 360) {
      $shotAr = Send-Cdp $ws "Page.captureScreenshot" @{ format = "png" }
      $shotArPath = Join-Path $tempDir "arena_360_cdp.png"
      [System.IO.File]::WriteAllBytes($shotArPath, [Convert]::FromBase64String($shotAr.data))
      Write-Host "Captured 360px Arena screenshot: $shotArPath"
    }
  }

  # v4: Bubble readability check (desktop >= 14px, mobile >= 13px)
  [void](Send-Cdp $ws "Emulation.setDeviceMetricsOverride" @{ width = 1280; height = 844; deviceScaleFactor = 2; mobile = $false })
  Start-Sleep -Milliseconds 50
  $deskBubbleFs = (Send-Cdp $ws "Runtime.evaluate" @{ expression = "parseFloat(getComputedStyle(document.querySelector('.seat-bubble')).fontSize)"; returnByValue = $true }).result.value
  Assert-Vp ($deskBubbleFs -ge 14) "[1280px Arena] .seat-bubble font-size >= 14px (got ${deskBubbleFs}px)"

  [void](Send-Cdp $ws "Emulation.setDeviceMetricsOverride" @{ width = 360; height = 740; deviceScaleFactor = 2; mobile = $true })
  Start-Sleep -Milliseconds 50
  $mobBubbleFs = (Send-Cdp $ws "Runtime.evaluate" @{ expression = "parseFloat(getComputedStyle(document.querySelector('.seat-bubble')).fontSize)"; returnByValue = $true }).result.value
  Assert-Vp ($mobBubbleFs -ge 13) "[360px Arena] .seat-bubble font-size >= 13px (got ${mobBubbleFs}px)"

  # v4: Mobile single-screen Arena fit with 20 used pills injected
  [void](Send-Cdp $ws "Runtime.evaluate" @{ expression = @"
(() => {
  const pills = document.getElementById('used-pills');
  pills.innerHTML = '';
  for (let i = 1; i <= 20; i++) {
    const sp = document.createElement('span');
    sp.className = 'rarity-pill tier-COMUNE';
    sp.textContent = 'Risposta ' + i + ' • Comune +10';
    pills.appendChild(sp);
  }
  document.getElementById('used-count').textContent = '20';
  return true;
})()
"@; returnByValue = $true })
  foreach ($mh in @(640, 740, 844)) {
    $mw = if ($mh -eq 844) { 390 } else { 360 }
    [void](Send-Cdp $ws "Emulation.setDeviceMetricsOverride" @{ width = $mw; height = $mh; deviceScaleFactor = 2; mobile = $true })
    Start-Sleep -Milliseconds 50
    $fit = (Send-Cdp $ws "Runtime.evaluate" @{ expression = @"
(() => {
  window.scrollTo(0, 500);
  const tb = document.getElementById('topbar').getBoundingClientRect();
  const bn = document.querySelector('.category-banner').getBoundingClientRect();
  const ar = document.getElementById('arena-screen').getBoundingClientRect();
  const dk = document.getElementById('input-dock').getBoundingClientRect();
  const up = document.querySelector('.used-panel').getBoundingClientRect();
  return {
    ih: window.innerHeight,
    sh: document.documentElement.scrollHeight,
    scrollY: window.scrollY,
    rootOvY: getComputedStyle(document.documentElement).overflowY,
    tbBottom: Math.round(tb.bottom),
    bnTop: Math.round(bn.top),
    arBottom: Math.round(ar.bottom),
    dkBottom: Math.round(dk.bottom),
    upBottom: Math.round(up.bottom)
  };
})()
"@; returnByValue = $true }).result.value
    Assert-Vp ($fit.upBottom -le $fit.ih + 2 -and $fit.sh -le $fit.ih + 2 -and $fit.scrollY -eq 0 -and $fit.bnTop -ge $fit.tbBottom - 1 -and $fit.rootOvY -eq 'hidden') `
      "[${mw}x${mh} Arena Fit] tbB=$($fit.tbBottom) bnT=$($fit.bnTop) upB=$($fit.upBottom) dkB=$($fit.dkBottom) sh=$($fit.sh) ih=$($fit.ih) sy=$($fit.scrollY) ov=$($fit.rootOvY)"
  }

  # v9: Keyboard-open compact HUD fit at 360x390 (typical mobile viewport with soft keyboard open)
  [void](Send-Cdp $ws "Emulation.setDeviceMetricsOverride" @{ width = 360; height = 390; deviceScaleFactor = 2; mobile = $true })
  Start-Sleep -Milliseconds 120
  $kbFit = (Send-Cdp $ws "Runtime.evaluate" @{ expression = @"
(() => {
  window.dispatchEvent(new Event('resize'));
  const kbOn = document.body.classList.contains('keyboard-open');
  const strip = document.getElementById('kb-live-strip');
  const stripRect = strip.getBoundingClientRect();
  const bn = document.querySelector('.category-banner').getBoundingClientRect();
  const dk = document.getElementById('input-dock').getBoundingClientRect();
  const up = document.querySelector('.used-panel').getBoundingClientRect();
  return {
    ih: window.innerHeight,
    kbOn,
    stripVisible: getComputedStyle(strip).display !== 'none' && stripRect.height >= 60,
    stripH: Math.round(stripRect.height),
    bnTop: Math.round(bn.top),
    dkBottom: Math.round(dk.bottom),
    upBottom: Math.round(up.bottom),
    scrollY: window.scrollY
  };
})()
"@; returnByValue = $true }).result.value
  Assert-Vp ($kbFit.kbOn -eq $true -and $kbFit.stripVisible -eq $true -and $kbFit.upBottom -le $kbFit.ih + 2 -and $kbFit.bnTop -ge 0 -and $kbFit.scrollY -eq 0) `
    "[360x390 Keyboard-Open HUD] $($kbFit | ConvertTo-Json -Compress)"
  $shotKb = Send-Cdp $ws "Page.captureScreenshot" @{ format = "png" }
  $shotKbPath = Join-Path $tempDir "arena_kb_360x390_cdp.png"
  [System.IO.File]::WriteAllBytes($shotKbPath, [Convert]::FromBase64String($shotKb.data))
  Write-Host "Captured 360x390 Keyboard-Open screenshot: $shotKbPath"
  [void](Send-Cdp $ws "Emulation.setDeviceMetricsOverride" @{ width = 360; height = 740; deviceScaleFactor = 2; mobile = $true })
  Start-Sleep -Milliseconds 80
  [void](Send-Cdp $ws "Runtime.evaluate" @{ expression = "window.dispatchEvent(new Event('resize'));"; returnByValue = $true })

  # v4: Pre-write survival across a bot turn transition
  $prewriteRes = (Send-Cdp $ws "Runtime.evaluate" @{ expression = @"
(async () => {
  try {
    const inp = document.getElementById('answer-input');
    const form = document.getElementById('answer-form');
    const ti = document.getElementById('turn-indicator');
    const promptText = (document.getElementById('cat-prompt').textContent || '').trim();
    const reg = window.PufferPackLoader.getRegistry();
    const cat = reg.list.find(c => promptText.includes(c.prompt));
    const submitSample = (val) => {
      inp.value = val;
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    };
    // If it starts on our turn, submit a valid answer so a bot gets the turn
    if (ti.textContent.includes('TOCCA A TE') && cat) {
      for (const [norm, info] of cat.exactMap.entries()) {
        submitSample(info.canonical);
        await new Promise(r => setTimeout(r, 80));
        if (!ti.textContent.includes('TOCCA A TE')) break;
      }
    }
    const enteredBotTurn = !ti.textContent.includes('TOCCA A TE');
    if (!enteredBotTurn) return { ok: false, reason: 'never reached bot turn: ' + ti.textContent };

    // Pre-write draft while bot is thinking
    inp.value = 'TestDraft';
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    // Pressing Enter while waiting must NOT clear the draft
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    const keptAfterEarlyEnter = inp.value === 'TestDraft';

    // Wait for bot(s) to finish and pass the turn back to human player (max 18s)
    let gotTurnBack = false;
    let valueAtTurnStart = '';
    let tiAtTurnStart = '';
    for (let i = 0; i < 180; i++) {
      await new Promise(r => setTimeout(r, 100));
      if (ti.textContent.includes('TOCCA A TE')) {
        gotTurnBack = true;
        valueAtTurnStart = inp.value;
        tiAtTurnStart = ti.textContent;
        break;
      }
    }
    return { ok: keptAfterEarlyEnter && gotTurnBack && valueAtTurnStart === 'TestDraft', keptAfterEarlyEnter, gotTurnBack, valueAtTurnStart, tiAtTurnStart };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
})()
"@; awaitPromise = $true; returnByValue = $true }).result.value
  Assert-Vp ($prewriteRes.ok -eq $true) `
    "Pre-write survives bot turn transition: $($prewriteRes | ConvertTo-Json -Compress)"

  # Results/Podium adversarial mobile check at 320px/360px/390px/1280px with 10 players, 16-char unbroken nicknames & 5 hearts
  [void](Send-Cdp $ws "Runtime.evaluate" @{ expression = @"
(() => {
  const tbody = document.getElementById('results-tbody');
  tbody.innerHTML = '';
  for (let i = 1; i <= 10; i++) {
    const tr = document.createElement('tr');
    if (i === 1) tr.className = 'first';
    tr.innerHTML = '<td>' + i + '</td><td>🐡 MMMMMMMMMMMMMMMM</td><td>9999 pt</td><td>🩷🩷🩷🩷🩷</td><td>42</td>';
    tbody.appendChild(tr);
  }
  document.getElementById('winner-headline').textContent = '🎉 VINCE 🐡 MMMMMMMMMMMMMMMM!';
  const rc = document.getElementById('rarest-card');
  rc.className = 'rarest-card tier-LEGGENDARIO';
  rc.innerHTML = '💎 RISPOSTA PIÙ RARA: <b>Sri Jayawardenepura Kotte</b> (Leggendario +100) — <i>MMMMMMMMMMMMMMMM</i>';
  document.getElementById('arena-screen').classList.add('hidden');
  document.getElementById('results-screen').classList.remove('hidden');
  return true;
})()
"@; returnByValue = $true })

  foreach ($rw in @(320, 360, 390, 1280)) {
    [void](Send-Cdp $ws "Emulation.setDeviceMetricsOverride" @{ width = $rw; height = 844; deviceScaleFactor = 2; mobile = ($rw -le 500) })
    Start-Sleep -Milliseconds 50
    $resCheck = (Send-Cdp $ws "Runtime.evaluate" @{ expression = @"
(() => {
  const audit = window.__pufferAudit('Results');
  const tw = document.querySelector('.table-wrap');
  return { audit, tableSw: tw.scrollWidth, tableCw: tw.clientWidth };
})()
"@; returnByValue = $true }).result.value
    Assert-Vp ($resCheck.audit.docSw -le $resCheck.audit.docCw + 1 -and $resCheck.audit.offenders.Count -eq 0 -and $resCheck.tableSw -le $resCheck.tableCw + 1) `
      "[${rw}px Results] sw=$($resCheck.audit.docSw) cw=$($resCheck.audit.docCw) tableSw=$($resCheck.tableSw) tableCw=$($resCheck.tableCw) offenders=$($resCheck.audit.offenders -join '; ')"
    if ($rw -eq 320) {
      $shotR = Send-Cdp $ws "Page.captureScreenshot" @{ format = "png" }
      $shotRPath = Join-Path $tempDir "results_320_fixed_cdp.png"
      [System.IO.File]::WriteAllBytes($shotRPath, [Convert]::FromBase64String($shotR.data))
      Write-Host "Captured 320px Results screenshot: $shotRPath"
    }
  }

  $jsErrors = (Send-Cdp $ws "Runtime.evaluate" @{ expression = "window.__pufferErrors"; returnByValue = $true }).result.value
  Assert-Vp ($jsErrors.Count -eq 0) "Zero uncaught JS errors across all viewports (got: $($jsErrors -join '; '))"

  $vpReport = @{ passed = $vpPassed; failed = $vpFailed; failures = @($vpFailures) } | ConvertTo-Json -Depth 5
  Write-Host $vpReport

  if ($unitObj.failed -gt 0 -or $vpFailed -gt 0) {
    throw "TEST SUITE FAILED: unit.failed=$($unitObj.failed), viewport.failed=$vpFailed"
  }
  Write-Host "`nALL STEP 1 TESTS PASSED! (Unit/Accuracy: $($unitObj.passed) passed, Viewport/UI CDP: $vpPassed passed, 0 failures)"
} finally {
  if ($ws) { try { $ws.Dispose() } catch {} }
  if ($edgeProc -and -not $edgeProc.HasExited) { try { Stop-Process -Id $edgeProc.Id -Force } catch {} }
  try { $listener.Stop(); $listener.Close() } catch {}
  try { $ps.EndInvoke($httpHandle) } catch {}
  try { $ps.Dispose(); $rs.Close(); $rs.Dispose() } catch {}
}
