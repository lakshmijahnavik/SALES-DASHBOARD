const express = require('express');
const cors = require('cors');
const path = require('path');
// Read .env from the project root, even if node is started from another folder
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const healthRoutes = require('./routes/health');
const reportRoutes = require('./routes/reports');
const lookupRoutes = require('./routes/lookups');

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use('/api', healthRoutes);
app.use('/api', reportRoutes);
app.use('/api', lookupRoutes);

app.use('/api', (req,res) => res.status(404).json({error:'API endpoint not found'}));
app.use((err,req,res,next) => {
  console.error(err);
  // Only messages we wrote ourselves (they carry a status) go to the browser.
  // Raw database errors stay in the server log so SQL details are never exposed.
  if (err.status) return res.status(err.status).json({error:err.message});
  res.status(500).json({error:'Something went wrong on the server.'});
});

app.listen(PORT, () => console.log(`Sales Dashboard running at http://localhost:${PORT}`));
