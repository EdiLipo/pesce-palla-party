# 🐡 Pesce Palla Party

Gioco multiplayer in **100% italiano** ispirato a **Krillion Puffer Party** (patata bollente a categorie con **punteggio basato sulla rarità**).

**Gioca subito online:** https://edilipo.github.io/pesce-palla-party/

## Caratteristiche
- **Database italiano massiccio** diviso in 4 livelli di rarità (`Comune +10`, `Non Comune +25`, `Raro +50`, `Leggendario +100`):
  - **Luoghi** (`db_luoghi.js`): Città italiane, Stati del mondo, Capitali, Monumenti famosi, Regioni/Isole/Laghi/Monti d'Italia, Città estere.
  - **Persone Famose & Personaggi** (`db_persone.js`): Personaggi storici, Cantanti italiani, Attori e registi, Sportivi, Scienziati/Scrittori, Cartoni/Disney, Anime/Manga, Videogiochi, Supereroi/Film/Serie TV.
  - **Cultura Italiana & Classici** (`db_cultura.js`): Piatti tipici, Squadre di calcio, Animali, Frutta/verdura/ingredienti, Brand e marchi famosi.
- **0ms di lag per turno:** validazione 100% locale con rimozione accenti/articoli, alias e fuzzy matching (Levenshtein).
- **3 modalità di gioco:**
  - **Stanza Online (PeerJS WebRTC)** con codice da 4 lettere e link d'invito condivisibile su WhatsApp/Discord.
  - **Gioca contro i Bot** (con difficoltà e rarità diverse).
  - **Un Solo Telefono (Passa il Telefono)** per giocare dal vivo.
- **Miccia nascosta condivisa (12–28s)** con buffer minimo di sicurezza (6/8/10s), digita in diretta e tasto **Accetta comunque (+50 Raro)** per l'Host.

## Come funziona il progetto
Progetto statico puro (zero build step, zero API key, zero database esterno). Apri `index.html` o pubblicalo su GitHub Pages / Vercel.
