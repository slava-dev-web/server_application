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
  // Se è già connesso (readyState === 1), esci subito
  if (mongoose.connection.readyState === 1) {
    return;
  }

  // Se c'è già una connessione in corso, attendi quella invece di aprirne una nuova
  if (!cachedPromise) {
    cachedPromise = mongoose.connect(process.env.MONGO_URI).finally(() => {
      cachedPromise = null;
    });
  }

  await cachedPromise;
}

// Aspetta che la connessione sia davvero completata prima di rispondere a qualsiasi rotta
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

if (process.env.NODE_ENV !== 'production') {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`🚀 Server locale su http://localhost:${PORT}`));
}

module.exports = app;