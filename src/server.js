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

const Elemento =
  mongoose.models.Elemento || mongoose.model('Elemento', elementoSchema);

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

module.exports = app;

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`Server avviato sulla porta ${PORT}`));
}