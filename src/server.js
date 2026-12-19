const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

let isConnected = false;

const connectDB = async () => {
  if (isConnected) return;
  await mongoose.connect(process.env.MONGO_URI, {
    dbName: 'agency_lms',
  });
  isConnected = true;
};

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

const Elemento =
  mongoose.models.Elemento || mongoose.model('Elemento', elementoSchema);

const Note =
  mongoose.models.Note || mongoose.model('Note', noteSchema);

// Pagina dedicata a Trello Clone con disclaimer legale/copyright
app.get('/', (req, res) => {
  res.status(200).send(`<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Trello Clone — Progetto Personale & API</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #0f172a;
      color: #f1f5f9;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      line-height: 1.6;
    }
    .card {
      max-width: 620px;
      width: 100%;
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 20px;
      padding: 36px 32px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35);
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: rgba(16, 185, 129, 0.14);
      border: 1px solid rgba(16, 185, 129, 0.4);
      color: #34d399;
      font-size: 12px;
      font-weight: 700;
      padding: 5px 12px;
      border-radius: 999px;
      margin-bottom: 18px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #10b981;
    }
    h1 {
      font-size: 28px;
      font-weight: 800;
      color: #f8fafc;
      margin-bottom: 8px;
    }
    .subtitle {
      font-size: 15px;
      color: #94a3b8;
      margin-bottom: 24px;
    }
    .section {
      background: #0f172a;
      border: 1px solid #334155;
      border-radius: 14px;
      padding: 18px 20px;
      margin-bottom: 16px;
    }
    .section h2 {
      font-size: 13px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      color: #cbd5e1;
      margin-bottom: 8px;
    }
    .section p {
      font-size: 13.5px;
      color: #94a3b8;
    }
    .disclaimer {
      border-color: rgba(245, 158, 11, 0.35);
      background: rgba(245, 158, 11, 0.08);
    }
    .disclaimer h2 {
      color: #fbbf24;
    }
    .endpoints {
      list-style: none;
      margin-top: 8px;
    }
    .endpoints li {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12.5px;
      color: #e2e8f0;
      padding: 4px 0;
    }
    .method {
      display: inline-block;
      min-width: 44px;
      font-weight: 700;
      color: #38bdf8;
    }
    .method.post { color: #34d399; }
    footer {
      text-align: center;
      font-size: 12px;
      color: #64748b;
      margin-top: 22px;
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

    <div class="section disclaimer">
      <h2>Avviso Legale & Copyright</h2>
      <p>
        Questo progetto è un'applicazione <strong>non ufficiale e indipendente</strong> creata a fini didattici e di studio.
        Non è in alcun modo affiliato, sponsorizzato, approvato o collegato ad <strong>Atlassian Pty Ltd</strong> o al servizio ufficiale <strong>Trello</strong>.
        Tutti i nomi, marchi e loghi citati appartengono ai rispettivi proprietari legittimi.
      </p>
    </div>

    <div class="section">
      <h2>Endpoint disponibili</h2>
      <ul class="endpoints">
        <li><span class="method">GET</span> /api/version — Stato versione app</li>
        <li><span class="method">GET</span> /api/note — Recupera le note salvate</li>
        <li><span class="method post">POST</span> /api/note — Crea una nuova nota</li>
      </ul>
    </div>

    <footer>
      © ${new Date().getFullYear()} Trello Clone (Progetto Didattico) · Nessun fine commerciale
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

// Recupera tutte le note salvate (dalla più recente)
app.get('/api/note', async (req, res) => {
  try {
    await connectDB();
    const notes = await Note.find({}).sort({ createdAt: -1 }).lean();
    res.status(200).json(notes);
  } catch (error) {
    res.status(500).json({ error: 'Errore nel recupero note' });
  }
});

// Crea una nuova nota validando category (enum) e description
app.post('/api/note', async (req, res) => {
  try {
    await connectDB();
    const { category, description } = req.body;

    if (!description || !description.trim()) {
      return res.status(400).json({ error: 'La descrizione è obbligatoria' });
    }

    if (!CATEGORIE_VALIDE.includes(category)) {
      return res.status(400).json({
        error: `Categoria non valida. Usa una tra: ${CATEGORIE_VALIDE.join(', ')}`,
      });
    }

    const nuovaNota = await Note.create({
      category,
      description: description.trim(),
    });

    res.status(201).json(nuovaNota);
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Errore nel salvataggio della nota' });
  }
});

module.exports = app;

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`Server avviato sulla porta ${PORT}`));
}