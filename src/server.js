require('dotenv').config();
require('node:dns').setServers(['8.8.8.8', '1.1.1.1']);

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

let isConnected = false;
async function connectDB() {
  if (isConnected) return;
  await mongoose.connect(process.env.MONGO_URI);
  isConnected = true;
  console.log('✅ Connesso a MongoDB Atlas');
}

app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(500).json({ message: 'Errore connessione database', error: err.message });
  }
});

app.get('/', (req, res) => {
  res.json({ status: 'Server online su Vercel!' });
});

// Qui aggiungerai le tue rotte (/api/register, /api/login, ecc.)

if (process.env.NODE_ENV !== 'production') {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`🚀 Server locale su http://localhost:${PORT}`));
}

module.exports = app;