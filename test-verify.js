require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY
);

async function manualVerify() {
  const email = 'Bakulgrosirherbal@gmail.com';
  const otp = '203010'; // kode dari email

  const now = new Date().toISOString();
  console.log('Waktu sekarang:', now);

  // Cari OTP
  const { data, error } = await supabase
    .from('otp_codes')
    .select('*')
    .eq('email', email)
    .eq('code', otp)
    .gt('expired_at', now)
    .order('created_at', { ascending: false })
    .limit(1);

  console.log('Hasil query:', data);
  console.log('Error query:', error);

  if (error || !data || data.length === 0) {
    console.log('❌ OTP tidak ditemukan atau query error');
    return;
  }

  console.log('✅ OTP valid:', data[0]);
}

manualVerify();
