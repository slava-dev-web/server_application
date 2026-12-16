require('dotenv').config();
require('node:dns').setServers(['8.8.8.8', '1.1.1.1']);

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

let cachedPromise = null;

async function connectDB() {
  if (mongoose.connection.readyState === 1) return;
  if (!cachedPromise) {
    cachedPromise = mongoose.connect(process.env.MONGO_URI).finally(() => {
      cachedPromise = null;
    });
  }
  await cachedPromise;
}

app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(500).type('text/plain').send(`Server avviato\nErrore connessione database: ${err.message}`);
  }
});

app.get('/', (req, res) => {
  res.type('text/plain').send('Server avviato\nDatabase connesso con successo è online');
});

// ROTTA PER LEGGERE SOLO LA VERSIONE DELL'APP
app.get('/api/version', async (req, res) => {
  try {
    // Sostituisci 'app_info' con il nome della tua collezione su MongoDB Atlas
    const doc = await mongoose.connection.db
      .collection('elementi')
      .findOne({}, { projection: { _id: 0, versionLog: 1 } });

    if (!doc || !doc.versionLog) {
      return res.status(404).json({ error: 'Versione non trovata' });
    }

    res.json({ versionLog: doc.versionLog });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

if (process.env.NODE_ENV !== 'production') {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`🚀 Server locale su http://localhost:${PORT}`));
}

module.exports = app;