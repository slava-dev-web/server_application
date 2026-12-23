const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

const DOWNLOAD_EXPIRES_AT = new Date('2026-12-25T23:59:59+01:00').getTime();
const ANDROID_APK_URL =
  'https://github.com/slava-dev-web/server_application/releases/tag/1.5.0';

let isConnected = false;

const connectDB = async () => {
  if (isConnected) return;
  await mongoose.connect(process.env.MONGO_URI, {
    dbName: 'agency_lms',
  });
  isConnected = true;
};

const MAX_IMAGE_LENGTH = 4 * 1024 * 1024; // ~4 MB in stringa base64

function validaFotoProfilo(valore) {
  if (typeof valore !== 'string') {
    return { ok: false, error: 'Formato foto profilo non valido' };
  }
  const pulito = valore.trim();
  if (!pulito) return { ok: true, value: '' };

  const isUrl = /^https?:\/\/.+/i.test(pulito);
  const isBase64Image =
    /^data:image\/(png|jpe?g|webp|gif|heic|heif);base64,[A-Za-z0-9+/=\s]+$/i.test(
      pulito
    );

  if (!isUrl && !isBase64Image) {
    return {
      ok: false,
      error:
        'La foto profilo deve essere un URL http(s) valido o un’immagine base64.',
    };
  }

  if (pulito.length > MAX_IMAGE_LENGTH) {
    return {
      ok: false,
      error:
        'L’immagine è troppo grande. Riduci la qualità o scegli un’altra foto.',
    };
  }

  return { ok: true, value: pulito };
}

const elementoSchema = new mongoose.Schema(
  {
    versionLog: String,
    Created: String,
  },
  { collection: 'elementi', strict: false }
);

const CATEGORIE_VALIDE = ['Nota', 'Corso', 'Urgente'];

const noteSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      enum: {
        values: CATEGORIE_VALIDE,
        message: 'Categoria non valida. Valori ammessi: Nota, Corso, Urgente',
      },
      required: [true, 'La categoria è obbligatoria'],
      default: 'Nota',
    },
    description: {
      type: String,
      required: [true, 'La descrizione è obbligatoria'],
      trim: true,
      maxlength: [140, 'La descrizione può avere massimo 140 caratteri'],
    },
  },
  { collection: 'notes', timestamps: true }
);

const utenteSchema = new mongoose.Schema(
  {
    nome: {
      type: String,
      required: [true, 'Il nome è obbligatorio'],
      trim: true,
      maxlength: [60, 'Il nome può avere massimo 60 caratteri'],
    },
    fotoProfilo: {
      type: String,
      trim: true,
      default: '',
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      sparse: true,
      unique: true,
    },
  },
  { collection: 'users', timestamps: true }
);

const Elemento =
  mongoose.models.Elemento || mongoose.model('Elemento', elementoSchema);

const Note =
  mongoose.models.Note || mongoose.model('Note', noteSchema);

const Utente =
  mongoose.models.Utente || mongoose.model('Utente', utenteSchema);

app.get('/', (req, res) => {
  const scaduto = Date.now() >= DOWNLOAD_EXPIRES_AT;

  res.status(200).send(`<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Trello Clone — Progetto Personale</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html {
      -webkit-text-size-adjust: 100%;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #0f172a;
      color: #f1f5f9;
      min-height: 100vh;
      min-height: 100dvh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: clamp(14px, 4vw, 32px);
      line-height: 1.6;
      overflow-x: hidden;
      position: relative;
    }

    /* Neve natalizia visibile anche su mobile sopra la card */
    .snow-container {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      overflow: hidden;
      z-index: 9999;
    }
    .snowflake {
      position: absolute;
      top: -10vh;
      color: #ffffff;
      user-select: none;
      -webkit-user-select: none;
      pointer-events: none;
      will-change: transform;
      animation-name: snowfall;
      animation-timing-function: linear;
      animation-iteration-count: infinite;
    }
    @keyframes snowfall {
      0% {
        transform: translate3d(0, -10vh, 0) rotate(0deg);
      }
      25% {
        transform: translate3d(var(--drift, 18px), 25vh, 0) rotate(90deg);
      }
      50% {
        transform: translate3d(calc(var(--drift, 18px) * -0.6), 55vh, 0) rotate(180deg);
      }
      75% {
        transform: translate3d(calc(var(--drift, 18px) * 0.8), 82vh, 0) rotate(270deg);
      }
      100% {
        transform: translate3d(0, 112vh, 0) rotate(360deg);
      }
    }

    .card {
      position: relative;
      z-index: 2;
      max-width: 640px;
      width: 100%;
      background: rgba(30, 41, 59, 0.94);
      backdrop-filter: blur(6px);
      border: 1px solid #334155;
      border-radius: clamp(16px, 3vw, 22px);
      padding: clamp(20px, 5vw, 38px) clamp(18px, 4.5vw, 34px);
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35);
      overflow-wrap: break-word;
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: rgba(16, 185, 129, 0.14);
      border: 1px solid rgba(16, 185, 129, 0.4);
      color: #34d399;
      font-size: clamp(10.5px, 2.5vw, 12px);
      font-weight: 700;
      padding: 5px 12px;
      border-radius: 999px;
      margin-bottom: clamp(14px, 3vw, 18px);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #10b981;
      flex-shrink: 0;
    }
    h1 {
      font-size: clamp(22px, 5.5vw, 30px);
      font-weight: 800;
      color: #f8fafc;
      margin-bottom: 8px;
      line-height: 1.25;
    }
    .subtitle {
      font-size: clamp(13.5px, 3vw, 15px);
      color: #94a3b8;
      margin-bottom: clamp(18px, 4vw, 24px);
    }
    .section {
      background: #0f172a;
      border: 1px solid #334155;
      border-radius: 14px;
      padding: clamp(14px, 3.5vw, 20px);
      margin-bottom: clamp(12px, 3vw, 16px);
    }
    .section h2 {
      font-size: clamp(11.5px, 2.5vw, 13px);
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      color: #cbd5e1;
      margin-bottom: 10px;
    }
    .section p {
      font-size: clamp(13px, 2.8vw, 13.5px);
      color: #94a3b8;
    }
    .download-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }
    .platform-box {
      display: flex;
      flex-direction: column;
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 12px;
      padding: 14px;
    }
    .section-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 8px;
      flex-wrap: wrap;
    }
    .platform-title {
      font-size: 14px;
      font-weight: 700;
      color: #f8fafc;
    }
    .status-pill {
      font-size: 10.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      padding: 3px 8px;
      border-radius: 999px;
      background: rgba(16, 185, 129, 0.14);
      border: 1px solid rgba(16, 185, 129, 0.4);
      color: #34d399;
      white-space: nowrap;
    }
    .status-pill.pending {
      background: rgba(148, 163, 184, 0.14);
      border-color: rgba(148, 163, 184, 0.35);
      color: #cbd5e1;
    }
    .status-pill.expired {
      background: rgba(239, 68, 68, 0.14);
      border-color: rgba(239, 68, 68, 0.4);
      color: #f87171;
    }
    .platform-box p {
      font-size: 12.5px;
      color: #94a3b8;
      flex: 1;
    }
    .countdown-box {
      margin-top: 10px;
      padding: 8px 10px;
      border-radius: 8px;
      background: rgba(56, 189, 248, 0.08);
      border: 1px solid rgba(56, 189, 248, 0.25);
      font-size: 12px;
      color: #bae6fd;
      text-align: center;
      font-variant-numeric: tabular-nums;
      font-weight: 600;
    }
    .countdown-box.expired {
      background: rgba(239, 68, 68, 0.08);
      border-color: rgba(239, 68, 68, 0.3);
      color: #fca5a5;
    }

    /* Bottone stile natalizio */
    .download-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      margin-top: 12px;
      padding: 11px 14px;
      border-radius: 10px;
      border: 1px solid rgba(251, 191, 36, 0.65);
      background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%);
      color: #ffffff;
      font-family: inherit;
      font-size: 13.5px;
      font-weight: 700;
      text-decoration: none;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(220, 38, 38, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.2);
      transition: transform 0.15s ease, box-shadow 0.15s ease, filter 0.15s ease;
    }
    .download-btn:hover {
      filter: brightness(1.08);
      transform: translateY(-1px);
      box-shadow: 0 6px 18px rgba(220, 38, 38, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.25);
    }
    .download-btn:active {
      transform: translateY(0);
    }
    .download-btn .tree-icon {
      font-size: 16px;
      line-height: 1;
    }
    .download-btn:disabled,
    .download-btn[aria-disabled="true"],
    .download-btn.disabled {
      background: #334155;
      color: #94a3b8;
      border: 1px solid #475569;
      box-shadow: none;
      cursor: not-allowed;
      pointer-events: none;
      opacity: 0.85;
      transform: none;
      filter: none;
    }
    .download-note {
      margin-top: 8px;
      font-size: 11.5px;
      color: #64748b;
      text-align: center;
    }
    .profile {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .avatar-wrap {
      position: relative;
      width: clamp(60px, 14vw, 72px);
      height: clamp(60px, 14vw, 72px);
      flex-shrink: 0;
      border-radius: 50%;
      overflow: hidden;
      background: linear-gradient(135deg, #3b82f6, #8b5cf6);
      border: 2px solid #475569;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      font-weight: 800;
      color: #fff;
      text-decoration: none;
    }
    .avatar-wrap img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .profile-info {
      min-width: 0;
      flex: 1;
    }
    .profile-name {
      font-size: clamp(14.5px, 3.2vw, 16px);
      font-weight: 700;
      color: #f8fafc;
      margin-bottom: 4px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 6px;
    }
    .profile-link {
      color: #38bdf8;
      text-decoration: none;
      font-weight: 600;
      word-break: break-word;
    }
    .profile-link:hover {
      text-decoration: underline;
    }
    .tags {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 10px;
    }
    .tag {
      font-size: 11.5px;
      font-weight: 600;
      color: #cbd5e1;
      background: #1e293b;
      border: 1px solid #334155;
      padding: 3px 9px;
      border-radius: 999px;
      white-space: nowrap;
    }
    .disclaimer {
      border-color: rgba(245, 158, 11, 0.35);
      background: rgba(245, 158, 11, 0.08);
    }
    .disclaimer h2 {
      color: #fbbf24;
    }
    footer {
      text-align: center;
      font-size: clamp(11px, 2.5vw, 12px);
      color: #64748b;
      margin-top: clamp(16px, 4vw, 22px);
    }

    @media (max-width: 520px) {
      .profile {
        flex-direction: column;
        text-align: center;
        gap: 12px;
      }
      .profile-name {
        justify-content: center;
      }
      .tags {
        justify-content: center;
      }
      .download-grid {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 360px) {
      .card {
        padding: 16px 14px;
      }
      .section {
        padding: 12px;
      }
      .tag {
        font-size: 11px;
        padding: 2px 8px;
      }
    }
  </style>
</head>
<body>
  <div id="snow-container" class="snow-container" aria-hidden="true"></div>

  <main class="card">
    <div class="badge"><span class="dot"></span> API Operativa</div>
    <h1>Trello Clone — Backend</h1>
    <p class="subtitle">
      Server API dedicato all'app mobile <strong>Trello Clone</strong>, sviluppato esclusivamente a scopo personale e dimostrativo.
    </p>

    <div class="section">
      <h2>Chi sono</h2>
      <div class="profile">
        <a href="https://github.com/slava-dev-web" target="_blank" rel="noopener noreferrer" class="avatar-wrap">
          <span>SW</span>
          <img
            src="https://github.com/slava-dev-web.png"
            alt="Foto profilo GitHub di slava-dev-web"
            onerror="this.style.display='none'"
          />
        </a>
        <div class="profile-info">
          <div class="profile-name">
            <span>Slava</span>
            <span>·</span>
            <a class="profile-link" href="https://github.com/slava-dev-web" target="_blank" rel="noopener noreferrer">GitHub</a>
            <span>·</span>
            <a class="profile-link" href="https://www.instagram.com/slava_webdev/" target="_blank" rel="noopener noreferrer">@slava_webdev</a>
          </div>
          <p>
            Studio <strong>Informatica all'università</strong> e mi appassiona sviluppare app mobile, siti web e backend da zero, sperimentando nuove tecnologie ogni giorno.
          </p>
          <div class="tags">
            <span class="tag">Informatica</span>
            <span class="tag">Web Dev</span>
            <span class="tag">React Native</span>
            <span class="tag">Typescript</span>
            <span class="tag">Javascript</span>
            <span class="tag">C & C++</span>
            <span class="tag">NextJs 16.4</span>
            <span class="tag">Node.js server express</span>
            <span class="tag">MongoDB</span>
          </div>
        </div>
      </div>
    </div>

    <div class="section">
      <h2>Download App</h2>
      <div class="download-grid">
        <div class="platform-box">
          <div class="section-head">
            <span class="platform-title">Android</span>
            <span id="android-status" class="status-pill ${scaduto ? 'expired' : ''}">
              ${scaduto ? 'Scaduto' : 'Disponibile'}
            </span>
          </div>
          <p>
            Scarica l'ultima build APK direttamente tramite <strong>GitHub Releases</strong>.
          </p>

          <div id="android-countdown" class="countdown-box ${scaduto ? 'expired' : ''}">
            ${scaduto ? 'Link di download scaduto' : 'Calcolo tempo rimanente...'}
          </div>

          ${
            scaduto
              ? `<button id="android-btn" type="button" class="download-btn" disabled aria-disabled="true">Download non più disponibile</button>`
              : `<a id="android-btn" class="download-btn" href="${ANDROID_APK_URL}" target="_blank" rel="noopener noreferrer"><span class="tree-icon" aria-hidden="true">🎄</span><span>Scarica v1.5.0 (.apk)</span></a>`
          }

          <p class="download-note">Distribuito via GitHub Releases in modo sicuro</p>
        </div>

        <div class="platform-box">
          <div class="section-head">
            <span class="platform-title">iOS</span>
            <span class="status-pill pending">In studio</span>
          </div>
          <p>
            Versione per iPhone/iPad in fase di valutazione (<strong>PWA</strong>, <strong>Expo Go</strong> o <strong>TestFlight</strong>).
          </p>
          <button
            type="button"
            class="download-btn"
            disabled
            aria-disabled="true"
          >
            Non disponibile
          </button>
        </div>
      </div>
    </div>

    <div class="section disclaimer">
      <h2>Avviso Legale & Copyright</h2>
      <p>
        Questo progetto è un'applicazione <strong>non ufficiale e indipendente</strong> creata a fini di studio e dimostrativo.
        Non è in alcun modo affiliato, sponsorizzato, approvato o collegato ad <strong>Atlassian Pty Ltd</strong> o al servizio ufficiale <strong>Trello</strong>.
        Tutti i nomi, marchi e loghi citati appartengono ai rispettivi proprietari legittimi.
      </p>
    </div>

    <footer>
      © ${new Date().getFullYear()} Trello Clone · Creato da @slava_webdev (Progetto Didattico)
    </footer>
  </main>

  <script>
    (function () {
      // Generazione neve natalizia casuale (ottimizzata per mobile)
      const snowContainer = document.getElementById('snow-container');
      if (snowContainer) {
        const isMobile = window.innerWidth <= 600;
        const flakeChars = ['❄', '❅', '❆', '•'];
        const flakeCount = isMobile ? 26 : 45;

        for (let i = 0; i < flakeCount; i++) {
          const flake = document.createElement('span');
          flake.className = 'snowflake';
          flake.textContent = flakeChars[Math.floor(Math.random() * flakeChars.length)];

          const left = Math.random() * 100;
          const size = isMobile ? (8 + Math.random() * 10) : (8 + Math.random() * 14);
          const opacity = isMobile ? (0.18 + Math.random() * 0.32) : (0.25 + Math.random() * 0.45);
          const duration = 7 + Math.random() * 12;
          const delay = -Math.random() * 19;
          const drift = (Math.random() * 36 - 18).toFixed(1) + 'px';

          flake.style.left = left + '%';
          flake.style.fontSize = size.toFixed(1) + 'px';
          flake.style.opacity = opacity.toFixed(2);
          flake.style.animationDuration = duration.toFixed(2) + 's';
          flake.style.animationDelay = delay.toFixed(2) + 's';
          flake.style.setProperty('--drift', drift);

          snowContainer.appendChild(flake);
        }
      }

      // Countdown download
      const expiresAt = ${DOWNLOAD_EXPIRES_AT};
      const countdownEl = document.getElementById('android-countdown');
      const statusEl = document.getElementById('android-status');

      function pad(n) {
        return String(n).padStart(2, '0');
      }

      function bloccaDownload() {
        if (countdownEl) {
          countdownEl.textContent = 'Link di download scaduto';
          countdownEl.classList.add('expired');
        }
        if (statusEl) {
          statusEl.textContent = 'Scaduto';
          statusEl.classList.add('expired');
        }
        const btn = document.getElementById('android-btn');
        if (btn) {
          if (btn.tagName === 'A') {
            const disabledBtn = document.createElement('button');
            disabledBtn.id = 'android-btn';
            disabledBtn.type = 'button';
            disabledBtn.className = 'download-btn';
            disabledBtn.disabled = true;
            disabledBtn.setAttribute('aria-disabled', 'true');
            disabledBtn.textContent = 'Download non più disponibile';
            btn.replaceWith(disabledBtn);
          } else {
            btn.disabled = true;
            btn.setAttribute('aria-disabled', 'true');
            btn.textContent = 'Download non più disponibile';
          }
        }
      }

      function aggiornaCountdown() {
        const diff = expiresAt - Date.now();
        if (diff <= 0) {
          bloccaDownload();
          if (timer) clearInterval(timer);
          return;
        }

        const giorni = Math.floor(diff / (1000 * 60 * 60 * 24));
        const ore = Math.floor((diff / (1000 * 60 * 60)) % 24);
        const minuti = Math.floor((diff / (1000 * 60)) % 60);
        const secondi = Math.floor((diff / 1000) % 60);

        if (countdownEl) {
          countdownEl.textContent =
            'Scade tra: ' +
            giorni + 'g ' +
            pad(ore) + 'h ' +
            pad(minuti) + 'm ' +
            pad(secondi) + 's';
        }
      }

      var timer = setInterval(aggiornaCountdown, 1000);
      aggiornaCountdown();
    })();
  </script>
</body>
</html>`);
});

// app.get('/api/version', async (req, res) => {
//   try {
//     await connectDB();
//     const elemento = await Elemento.findOne({}).lean();
//     res.status(200).json({
//       versionLog: elemento?.versionLog || '',
//       Created: elemento?.Created || elemento?.created || '',
//     });
//   } catch (error) {
//     res.status(500).json({ error: 'Errore nel recupero dati dal database' });
//   }
// });

app.get('/api/note', async (req, res) => {
  try {
    await connectDB();
    const notes = await Note.find({}).sort({ createdAt: -1 }).lean();
    res.status(200).json(notes);
  } catch (error) {
    res.status(500).json({ error: 'Errore nel recupero note' });
  }
});

// Recupera gli utenti (o filtra per ?email=...)
app.get('/api/utente', async (req, res) => {
  try {
    await connectDB();
    const { email } = req.query;
    const filtro = email ? { email: String(email).trim().toLowerCase() } : {};
    const utenti = await Utente.find(filtro).sort({ createdAt: -1 }).lean();
    res.status(200).json(utenti);
  } catch (error) {
    res.status(500).json({ error: 'Errore nel recupero utenti' });
  }
});

// Recupera un singolo utente tramite ID
app.get('/api/utente/:id', async (req, res) => {
  try {
    await connectDB();
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'ID utente non valido' });
    }
    const utente = await Utente.findById(id).lean();
    if (!utente) {
      return res.status(404).json({ error: 'Utente non trovato' });
    }
    res.status(200).json(utente);
  } catch (error) {
    res.status(500).json({ error: 'Errore nel recupero utente' });
  }
});

// Crea un nuovo utente (con supporto foto profilo URL o base64)
app.post('/api/utente', async (req, res) => {
  try {
    await connectDB();
    const { nome, fotoProfilo = '', email } = req.body || {};

    if (!nome || typeof nome !== 'string' || !nome.trim()) {
      return res.status(400).json({ error: 'Il nome è obbligatorio' });
    }

    const fotoCheck = validaFotoProfilo(fotoProfilo);
    if (!fotoCheck.ok) {
      return res.status(400).json({ error: fotoCheck.error });
    }

    const nuovoUtente = await Utente.create({
      nome: nome.trim(),
      fotoProfilo: fotoCheck.value,
      ...(email && typeof email === 'string' && email.trim()
        ? { email: email.trim().toLowerCase() }
        : {}),
    });

    res.status(201).json(nuovoUtente);
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(409)
        .json({ error: 'Esiste già un utente con questa email' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Errore nella creazione utente' });
  }
});

// Aggiorna nome e/o foto profilo di un utente esistente
app.put('/api/utente/:id', async (req, res) => {
  try {
    await connectDB();
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'ID utente non valido' });
    }

    const { nome, fotoProfilo } = req.body || {};
    const update = {};

    if (typeof nome === 'string' && nome.trim()) {
      update.nome = nome.trim();
    }

    if (fotoProfilo !== undefined) {
      const fotoCheck = validaFotoProfilo(fotoProfilo);
      if (!fotoCheck.ok) {
        return res.status(400).json({ error: fotoCheck.error });
      }
      update.fotoProfilo = fotoCheck.value;
    }

    if (Object.keys(update).length === 0) {
      return res.status(400).json({ error: 'Nessun campo valido da aggiornare' });
    }

    const utente = await Utente.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    }).lean();

    if (!utente) {
      return res.status(404).json({ error: 'Utente non trovato' });
    }

    res.status(200).json(utente);
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Errore nell’aggiornamento utente' });
  }
});

// Gestione pulita payload troppo grandi (es. immagine base64 > 5 MB)
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({
      error: 'Immagine troppo grande (limite massimo 5 MB).',
    });
  }
  next(err);
});

module.exports = app;

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`Server avviato sulla porta ${PORT}`));
}