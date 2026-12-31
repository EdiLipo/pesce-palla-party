// PESCE PALLA PARTY — Lazy Loader per gli 8 Pacchetti Tematici (zero fetch/CORS, funziona anche su file:// e GitHub Pages)
(function (root) {
  'use strict';

  const E = root.PufferEngine;
  const CFG = E.GAME_CONFIG;
  const MANIFEST = root.PUFFER_PACK_MANIFEST;

  const registry = E.createRegistry();
  const scriptPromises = new Map(); // src -> Promise<void>
  const packPromises = new Map();   // packId -> Promise<object>

  const BASE_URL = (typeof document !== 'undefined' && document.currentScript && document.currentScript.src)
    ? new URL('./', document.currentScript.src).href
    : '';

  function resolveScriptUrl(src) {
    const ver = (MANIFEST && MANIFEST.ASSET_VERSION) ? String(MANIFEST.ASSET_VERSION) : '';
    const versioned = (ver && !src.includes('?')) ? `${src}?v=${encodeURIComponent(ver)}` : src;
    if (!BASE_URL) return versioned;
    try {
      return new URL(versioned, BASE_URL).href;
    } catch {
      return versioned;
    }
  }

  function findScriptElement(src) {
    const scripts = document.querySelectorAll('script[data-puffer-pack-src]');
    for (let i = 0; i < scripts.length; i++) {
      if (scripts[i].dataset.pufferPackSrc === src) return scripts[i];
    }
    return null;
  }

  function invalidateScript(src) {
    scriptPromises.delete(src);
    const el = findScriptElement(src);
    if (el) el.remove();
  }

  function loadScriptOnce(src) {
    if (scriptPromises.has(src)) {
      return scriptPromises.get(src);
    }

    const resolvedUrl = resolveScriptUrl(src);
    const p = new Promise((resolve, reject) => {
      const existing = findScriptElement(src);
      if (existing && existing.dataset.pufferLoaded === '1') {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = resolvedUrl;
      script.async = true;
      script.dataset.pufferPackSrc = src;

      const timer = setTimeout(() => {
        scriptPromises.delete(src);
        script.remove();
        reject(new Error(`Timeout caricamento pacchetto (${src}). Controlla la connessione.`));
      }, CFG.PACK_LOAD_TIMEOUT_MS);

      script.onload = () => {
        clearTimeout(timer);
        script.dataset.pufferLoaded = '1';
        resolve();
      };

      script.onerror = () => {
        clearTimeout(timer);
        scriptPromises.delete(src);
        script.remove();
        reject(new Error(`Impossibile caricare lo script del pacchetto: ${src}`));
      };

      document.head.appendChild(script);
    });

    scriptPromises.set(src, p);
    return p;
  }

  function resolveRequestedPackIds(selection) {
    if (!MANIFEST || !Array.isArray(MANIFEST.PACKS)) return [];
    const allIds = MANIFEST.PACKS.map(p => p.id);
    if (!selection || selection === E.THEME_PACKS.ALL) return allIds;
    if (typeof selection === 'string') {
      return MANIFEST.PACK_BY_ID[selection] ? [selection] : [];
    }
    if (Array.isArray(selection)) {
      if (selection.length === 0 || selection.includes(E.THEME_PACKS.ALL)) return allIds;
      return [...new Set(selection.filter(id => Boolean(MANIFEST.PACK_BY_ID[id])))];
    }
    return allIds;
  }

  function loadPack(packId) {
    const meta = MANIFEST && MANIFEST.PACK_BY_ID ? MANIFEST.PACK_BY_ID[packId] : null;
    if (!meta) {
      return Promise.reject(new Error(`Pacchetto sconosciuto: ${packId}`));
    }
    if (registry.loadedPacks.has(packId)) {
      return Promise.resolve(meta);
    }
    if (packPromises.has(packId)) {
      return packPromises.get(packId);
    }

    const scriptsToLoad = [...(meta.extraScripts || []), meta.script];
    const p = scriptsToLoad.reduce((chain, src) => chain.then(() => loadScriptOnce(src)), Promise.resolve())
      .then(() => {
        const packData = root.PUFFER_PACKS && root.PUFFER_PACKS[packId];
        if (!Array.isArray(packData)) {
          invalidateScript(meta.script);
          throw new Error(`Dati mancanti nel pacchetto ${packId}`);
        }
        const compactPacks = meta.compactPackGlobal ? (root[meta.compactPackGlobal] || null) : null;
        if (meta.compactPackGlobal && !compactPacks) {
          for (const extra of (meta.extraScripts || [])) invalidateScript(extra);
          throw new Error(`Dataset ausiliario mancante nel pacchetto ${packId}`);
        }
        E.registerPack(registry, packId, packData, compactPacks);
        return meta;
      })
      .catch(err => {
        packPromises.delete(packId);
        throw err;
      });

    packPromises.set(packId, p);
    return p;
  }

  async function loadPacks(selection, onProgress) {
    const ids = resolveRequestedPackIds(selection);
    const total = ids.length;
    let done = 0;

    if (typeof onProgress === 'function') {
      onProgress({ done, total, ids });
    }

    await Promise.all(ids.map(async id => {
      await loadPack(id);
      done += 1;
      if (typeof onProgress === 'function') {
        onProgress({ done, total, packId: id, ids });
      }
    }));

    return registry;
  }

  function isPackLoaded(packId) {
    return registry.loadedPacks.has(packId);
  }

  function getPackStats() {
    if (!MANIFEST) {
      return { packs: [], totalPlanned: 0, totalReady: 0, loadedPacksCount: 0, loadedAnswersCount: 0 };
    }

    const readyCountByPack = {};
    for (const cat of MANIFEST.CATEGORIES) {
      if (cat.status === MANIFEST.DATASET_STATUS.READY) {
        readyCountByPack[cat.packId] = (readyCountByPack[cat.packId] || 0) + 1;
      }
    }

    const answersByPack = {};
    for (const cat of registry.list) {
      const pid = cat.packId || cat.group;
      answersByPack[pid] = (answersByPack[pid] || 0) + cat.canonicalCount;
    }

    const packs = MANIFEST.PACKS.map(p => ({
      ...p,
      readyCount: readyCountByPack[p.id] || 0,
      loaded: registry.loadedPacks.has(p.id),
      loadedAnswers: answersByPack[p.id] || 0,
    }));

    return {
      packs,
      totalPlanned: MANIFEST.TOTAL_CATEGORIES,
      totalReady: MANIFEST.READY_CATEGORIES,
      loadedPacksCount: registry.loadedPacks.size,
      loadedCategoriesCount: registry.list.length,
      loadedAnswersCount: registry.totalCanonical,
    };
  }

  root.PufferPackLoader = Object.freeze({
    getManifest: () => MANIFEST,
    getRegistry: () => registry,
    resolveRequestedPackIds,
    isPackLoaded,
    loadPack,
    loadPacks,
    getPackStats,
  });
})(typeof window !== 'undefined' ? window : globalThis);
