require('dotenv').config();

const express = require('express');
const path = require('path');
const session = require('express-session');
const axios = require('axios');
const app = express();
const port = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// ========== MIDDLEWARE GLOBAL ==========
app.set('trust proxy', 1);
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json({ limit: '10mb' }));

// ========== SESSION ==========
let sessionConfig = {
  name: 'darkai_session_id',
  secret: process.env.SESSION_SECRET || 'darkai_permanent_secret_key',
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    secure: isProduction,
    sameSite: 'lax',
    maxAge: 100 * 365 * 24 * 60 * 60 * 1000,
    path: '/',
    httpOnly: true
  }
};
// Gunakan PostgreSQL session store hanya jika SUPABASE_DB_URL tersedia (Vercel)
if (process.env.SUPABASE_DB_URL) {
  try {
    const pgSession = require('connect-pg-simple')(session);
    const { Pool } = require('pg');
    const pool = new Pool({
      connectionString: process.env.SUPABASE_DB_URL,
      ssl: { rejectUnauthorized: false }
    });
    sessionConfig.store = new pgSession({ pool, tableName: 'session' });
  } catch (e) {
    console.log('⚠️ PostgreSQL session store not available, using memory store');
  }
}

app.use(session(sessionConfig));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
// ========== IMPORT ROUTES ==========
const darkaiRoutes = require('./routes/darkaiRoutes');
const dorkingRoutes = require('./routes/dorkingRoutes');
const scanRoutes = require('./routes/scanRoutes');
const dbdumpRoutes = require('./routes/dbdumpRoutes');
const dumpRoutes = require('./routes/dumpRoutes');
const sqlscanRoutes = require('./routes/sqlscanRoutes');
const exploitRoutes = require('./routes/exploitRoutes');
const darkmodeRoutes = require('./routes/darkmodeRoutes');
const authRoutes = require('./routes/auth');
const fdwRoutes = require('./routes/fdwRoutes');
const curlRoutes = require('./routes/curlRoutes');
const settingRoutes = require('./routes/settingRoutes');
// DUAL MODE DETECTION
console.log(`🌐 SERVER MODE: ${process.env.VERCEL ? 'VERCEL' : 'LOCALHOST'}`);
// ========== ROUTES ==========
app.use('/', authRoutes);
app.use('/', darkaiRoutes);
app.use('/api', dorkingRoutes);
app.use('/api', scanRoutes);
app.use('/api', dbdumpRoutes);
app.use('/api/sqlscan', sqlscanRoutes);
app.use('/api/fdw', fdwRoutes);
app.use('/api', require('./routes/aiRoutes'));
app.use('/api', require('./routes/intipRoutes'));
app.use('/api/settings', settingRoutes);

// Bot Telegram - Dual Bot Webhook (Vercel)
if (process.env.VERCEL) {
  const { createBot, BOT1_TOKEN, BOT2_TOKEN } = require('./bot');
  const bot1 = createBot(BOT1_TOKEN, 'MHP Bot Lama');
  const bot2 = createBot(BOT2_TOKEN, 'MHP Bot Baru');

  // Auto-set webhook setiap deploy
  const VERCEL_URL = 'https://mhp-dark-ai.vercel.app';
  bot1.setWebHook(`${VERCEL_URL}/bot/webhook`);
  bot2.setWebHook(`${VERCEL_URL}/bot/webhook`);
  console.log('🌐 Webhook auto-set ke Vercel');

  app.post('/bot/webhook', (req, res) => {
    try {
      bot1.processUpdate(req.body);
      bot2.processUpdate(req.body);
      res.sendStatus(200);
    } catch(e) {
      console.error('Webhook error:', e.message);
      res.sendStatus(500);
    }
  });
  console.log('🤖 Dual Bot mode: VERCEL (Webhook)');
}
// Web Search Endpoint (Gedor)
app.post('/api/gedor', async (req, res) => {
  const { dork, num = 20 } = req.body;
  if (!dork) return res.status(400).json({ error: 'Isi querynya!' });

  try {
    const response = await axios.get('https://serpapi.com/search', {
      params: {
        q: dork,
        api_key: process.env.SERPAPI_KEY,
        num: num,
        engine: 'google'
      },
      timeout: 15000
    });
    const results = (response.data.organic_results || []).map(r => ({
      title: r.title,
      link: r.link,
      snippet: r.snippet
    }));
    res.json({ status: 'GEDORAN JALAN!', total_results: results.length, results });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.use('/api/exploit', exploitRoutes);
app.use('/api/curl', curlRoutes);
app.use('/api/darkmode', darkmodeRoutes);

// ========== 404 HANDLER ==========
app.use((req, res, next) => {
  res.status(404).render('404', { title: 'Halaman Tidak Ditemukan' });
});

// ========== CEK ENVIRONMENT VARIABLE (SEMENTARA) ==========
app.get('/debug-env', (req, res) => {
  const hasSerpApi = !!process.env.SERPAPI_KEY;
  res.json({
    hasSERPAPI_KEY: hasSerpApi,
    nodeEnv: process.env.NODE_ENV
  });
});

// ========== START SERVER ==========
const server = app.listen(port, () => {
  console.log(`Server berjalan di http://localhost:${port}`);
});

server.keepAliveTimeout = 600000;
server.headersTimeout = 610000;
server.timeout = 600000;
