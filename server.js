import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import bodyParser from 'body-parser';
import cors from 'cors';

import mainRoutes from './Routes/mainRoutes.js';
import auth from './Routes/auth.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// ----------------------
// CORS Configuration
// ----------------------
// Frontend is on a subdomain
app.use(cors({
  origin: 'https://shop.manjulafurniture.com', // remove trailing slash
  credentials: true
}));

// ----------------------
// Body Parser
// ----------------------
app.use(bodyParser.json({ limit: '20mb' }));
app.use(bodyParser.urlencoded({ limit: '20mb', extended: true }));

// ----------------------
// Static Uploads
// ----------------------
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ----------------------
// API Routes
// ----------------------
app.use('/api/admin/main', mainRoutes);
app.use('/api/auth', auth);

// ----------------------
// Health Check
// ----------------------
app.get('/', (req, res) => {
  res.json({ status: 'API is running' });
});

// ----------------------
// Start Server
// ----------------------
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
