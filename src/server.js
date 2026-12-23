const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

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
  if (typeof valore !== 'string') return { ok: false, error: 'Formato foto profilo non valido' };
  const pulito = valore.trim();
  if (!pulito) return { ok: true, value: '' };

  const isUrl = /^https?:\/\/.+/i.test(pulito);
  const isBase64Image = /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i.test(pulito);

  if (!isUrl && !isBase64Image) {
    return {
      ok: false,
      error: 'La foto profilo deve essere un URL http(s) valido o un’immagine base64.',
    };
  }

  if (pulito.length > MAX_IMAGE_LENGTH) {
    return {
      ok: false,
      error: 'L’immagine è troppo grande. Riduci la qualità o scegli un’altra foto.',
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
  res.status(200).send(`<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Trello Clone — Progetto Personale & API</title>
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
    }
    .card {
      max-width: 640px;
      width: 100%;
      background: #1e293b;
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
    .platform-box p {
      font-size: 12.5px;
      color: #94a3b8;
      flex: 1;
    }
    .download-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      margin-top: 12px;
      padding: 11px 14px;
      border-radius: 10px;
      border: none;
      background: #38bdf8;
      color: #0f172a;
      font-family: inherit;
      font-size: 13.5px;
      font-weight: 700;
      text-decoration: none;
      cursor: pointer;
      transition: opacity 0.15s ease;
    }
    .download-btn:hover {
      opacity: 0.9;
    }
    .download-btn:disabled,
    .download-btn[aria-disabled="true"] {
      background: #334155;
      color: #94a3b8;
      border: 1px solid #475569;
      cursor: not-allowed;
      pointer-events: none;
      opacity: 0.8;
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
  <main class="card">
    <div class="badge"><span class="dot"></span> API Operativa</div>
    <h1>Trello Clone — Backend</h1>
    <p class="subtitle">
      Server API dedicato all'app mobile <strong>Trello Clone</strong>, sviluppato esclusivamente a scopo personale, educativo e dimostrativo.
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
            <span class="tag">Node.js</span>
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
            <span class="status-pill">Disponibile</span>
          </div>
          <p>
            Scarica l'ultima build APK direttamente tramite <strong>GitHub Releases</strong>.
          </p>
          <a
            class="download-btn"
            href="https://github.com/slava-dev-web/server_application/releases/tag/1.5.0"
            target="_blank"
            rel="noopener noreferrer"
          >
            Scarica v1.5.0 (.apk)
          </a>
          <p class="download-note">Distribuito via GitHub Releases</p>
        </div>

        <div class="platform-box">
          <div class="section-head">
            <span class="platform-title">iOS</span>
            <span class="status-pill pending">In studio</span>
          </div>
          <p>
            Versione per iPhone/iPad in fase di sviluppo.
          </p>
          <button
            type="button"
            class="download-btn"
            disabled
            aria-disabled="true"
          >
            Non ancora disponibile
          </button>
        </div>
      </div>
    </div>

    <div class="section disclaimer">
      <h2>Avviso Legale & Copyright</h2>
      <p>
        Questo progetto è un'applicazione <strong>non ufficiale e indipendente</strong> creata a fini didattici e di studio.
        Non è in alcun modo affiliato, sponsorizzato, approvato o collegato ad <strong>Atlassian Pty Ltd</strong> o al servizio ufficiale <strong>Trello</strong>.
        Tutti i nomi, marchi e loghi citati appartengono ai rispettivi proprietari legittimi.
      </p>
    </div>

    <footer>
      © ${new Date().getFullYear()} Trello Clone · Creato da @slava_webdev (Progetto Didattico)
    </footer>
  </main>
</body>
</html>`);
});

app.get('/api/version', async (req, res) => {
  try {
    await connectDB();
    const elemento = await Elemento.findOne({}).lean();
    res.status(200).json({
      versionLog: elemento?.versionLog || '',
      Created: elemento?.Created || elemento?.created || '',
    });
  } catch (error) {
    res.status(500).json({ error: 'Errore nel recupero dati dal database' });
  }
});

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
      return res.status(409).json({ error: 'Esiste già un utente con questa email' });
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