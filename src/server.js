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

app.get('/', (req, res) => {
  res.status(200).send('Server Agency_lms operativo');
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