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
    // Specifica esplicitamente il database 'agency_lms'
    cachedPromise = mongoose.connect(process.env.MONGO_URI, {
      dbName: 'agency_lms',
    }).finally(() => {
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
  res.type('text/plain').send('Server avviato\nDatabase connesso con successo è online \n Il server online non da` nessuna possibilità di leggere o modificarne nessun elemento nell`ispeziona del browser utilizzato. \n Inoltre il Server web serve solo per fare TEST per applicazioni native');
});

// Legge solo 'versionLog' dalla collection 'elementi' del database 'agency_lms'
app.get('/api/version', async (req, res) => {
  try {
    const doc = await mongoose.connection.db
      .collection('elementi')
      .findOne({}, { projection: { _id: 0, versionLog: 1, Created } });

    if (!doc || !doc.versionLog || !doc.Created) {
      return res.status(404).json({ error: 'Versione e autore non trovato nella collection elementi' });
    }

    res.json({ versionLog: doc.versionLog, Created: doc.Created });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

if (process.env.NODE_ENV !== 'production') {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`🚀 Server locale su http://localhost:${PORT}`));
}

module.exports = app;