const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');
const { v4: uuidv4 } = require('uuid');
const nodemailer = require('nodemailer');
const bcrypt = require('bcryptjs');

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// ==================== LOGIN GOOGLE ====================
router.post('/firebase', async (req, res) => {
  const { email, displayName, photoURL } = req.body;
  if (!email) return res.status(400).json({ success: false, error: 'Email required' });
  try {
    let { data: user } = await supabase.from('dardcor_users').select('*').eq('email', email).single();
    if (!user) {
      const newUser = { id: uuidv4(), email, username: displayName || email.split('@')[0], profile_image: photoURL || null };
      const { data: inserted } = await supabase.from('dardcor_users').insert(newUser).select().single();
      user = inserted;
    }
    req.session.userAccount = user;
    res.cookie('darkai_uid', user.id, { maxAge: 10*365*24*60*60*1000, httpOnly: true, sameSite: 'lax' });
    req.session.save(err => {
      if (err) return res.status(500).json({ success: false, error: 'Session error' });
      res.json({ success: true, redirectUrl: '/darkaichat/darkai-ai' });
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ==================== REGISTER ====================
router.post('/register', async (req, res) => {
  const { email, username, password } = req.body;
  if (!email || !username || !password) {
    return res.status(400).json({ success: false, error: 'Email, username, dan password diperlukan' });
  }

  try {
    const { data: existing } = await supabase.from('dardcor_users').select('id').eq('email', email);
    if (existing && existing.length > 0) {
      return res.status(400).json({ success: false, message: 'Email sudah terdaftar.' });
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expired_at = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    await supabase.from('otp_codes').delete().eq('email', email);
    const { error: insertErr } = await supabase.from('otp_codes').insert({
      email,
      code,
      expired_at,
      temp_password: password,
      temp_username: username
    });
    if (insertErr) return res.status(500).json({ success: false, error: 'Gagal menyimpan OTP' });

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Kode OTP Registrasi MHP',
      html: `<p>Kode OTP Anda: <b>${code}</b></p><p>Kode berlaku 5 menit.</p>`
    });

    res.json({ success: true, redirectUrl: '/verify-otp' });
    } catch (err) {
  console.error('VERIFY ERROR:', err.message);
  res.status(500).json({ success: false, error: 'Server error: ' + err.message });
} 
});
// ==================== HALAMAN VERIFIKASI OTP ====================
router.get('/verify-otp', (req, res) => {
    res.render('verify', { email: req.query.email });
});
// ==================== VERIFIKASI OTP ====================
router.post('/verify-otp', async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) return res.status(400).json({ success: false, error: 'Email dan OTP diperlukan' });

  try {
    const now = new Date().toISOString();

    const { data: otps, error: otpErr } = await supabase
      .from('otp_codes')
      .select('*')
      .eq('email', email)
      .eq('code', otp)
      .gt('expired_at', now)
      .order('created_at', { ascending: false })
      .limit(1);

    if (otpErr || !otps || otps.length === 0) {
      return res.status(400).json({ success: false, error: 'OTP salah atau sudah kadaluarsa' });
    }

    const otpRecord = otps[0];

    // Hapus OTP
    await supabase.from('otp_codes').delete().eq('Primary', otpRecord.Primary);

    // Cek user exist
    const { data: users } = await supabase.from('dardcor_users').select('*').eq('email', email);
    let user;

    if (users && users.length > 0) {
      user = users[0];
    } else {
      // Ambil dari body (localStorage) dulu, fallback ke otpRecord
      const plainPassword = req.body.password || otpRecord.temp_password || '';
      const username = req.body.username || otpRecord.temp_username || email.split('@')[0];
      const hashedPassword = plainPassword ? await bcrypt.hash(plainPassword, 12) : null;

      const newUser = {
        id: uuidv4(),
        email,
        username,
        password: hashedPassword,
        profile_image: null
      };

      const { data: inserted, error: insertErr } = await supabase
        .from('dardcor_users')
        .insert(newUser)
        .select();

      if (insertErr) {
        return res.status(500).json({ success: false, error: 'Gagal membuat akun: ' + insertErr.message });
      }
      user = inserted[0];
    }

    req.session.userAccount = user;
    res.cookie('darkai_uid', user.id, {
      maxAge: 10 * 365 * 24 * 60 * 60 * 1000,
      httpOnly: true,
      sameSite: 'lax'
    });
    req.session.save(err => {
      if (err) return res.status(500).json({ success: false, error: 'Session error' });
      res.json({ success: true, redirectUrl: '/darkaichat/darkai-ai' });
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});
module.exports = router;

// DEBUG ENDPOINT
router.get('/debug-email', (req, res) => {
  res.json({
    EMAIL_USER: process.env.EMAIL_USER || 'NOT FOUND',
    EMAIL_PASS: process.env.EMAIL_PASS ? 'EXISTS (hidden)' : 'NOT FOUND',
    SUPABASE_URL: process.env.SUPABASE_URL || 'NOT FOUND',
    env_keys: Object.keys(process.env).filter(k => k.includes('EMAIL') || k.includes('SUPABASE'))
  });
});

router.get('/debug-db', async (req, res) => {
  if (process.env.SUPABASE_DB_URL) {
    const { Pool } = require('pg');
    const pool = new Pool({
      connectionString: process.env.SUPABASE_DB_URL,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 5000
    });
    try {
      const result = await pool.query('SELECT NOW()');
      await pool.end();
      res.json({ success: true, time: result.rows[0].now });
    } catch (e) {
      res.json({ success: false, error: e.message });
    }
  } else {
    res.json({ success: false, error: 'SUPABASE_DB_URL not set' });
  }
});
