require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

// Inisialisasi Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

const testEmail = 'debugtest@example.com';
const testOtp = '999999';

async function runDiagnostic() {
  console.log('🧪 Memulai Diagnostik OTP...\n');

  // 1. Hapus data tes lama
  console.log(`🗑️ Membersihkan data tes untuk ${testEmail}...`);
  await supabase.from('otp_codes').delete().eq('email', testEmail);
  console.log('✅ Data lama dibersihkan.\n');

  // 2. Masukkan OTP uji coba baru
  const expiredAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
  console.log(`📝 Memasukkan OTP: ${testOtp}, expired: ${expiredAt}`);

  const { error: insertError } = await supabase.from('otp_codes').insert({
    email: testEmail,
    code: testOtp,
    expired_at: expiredAt
  });

  if (insertError) {
    console.error('❌ GAGAL INSERT:', insertError);
    return;
  }
  console.log('✅ OTP berhasil dimasukkan.\n');

  // 3. Cek isi tabel sekarang
  console.log('📊 Melihat isi tabel...');
  const { data: allData } = await supabase.from('otp_codes').select('*');
  console.log('Isi tabel otp_codes:', allData);
  console.log('');

  // 4. Mencoba mengambil OTP (persis seperti di endpoint verify-otp)
  console.log(`🔍 Mencari OTP: email=${testEmail}, code=${testOtp}...`);
  
  const now = new Date().toISOString();
  console.log(`   Waktu sekarang: ${now}`);

  // --- INI ADALAH BAGIAN KRUSIAL YANG AKAN KITA CEK ---
  const { data: foundData, error: findError } = await supabase
    .from('otp_codes')
    .select('*')
    .eq('email', testEmail)
    .eq('code', testOtp)
    .gt('expired_at', now)
    .order('created_at', { ascending: false })
    .limit(1);

  console.log('   Hasil query:');
  console.log('   Data:', JSON.stringify(foundData, null, 2));
  console.log('   Error:', findError);
  console.log('');

  if (findError) {
    console.error('❌ GAGAL VERIFIKASI:', findError);
  } else if (foundData && foundData.length > 0) {
    console.log('✅ VERIFIKASI SUKSES, OTP valid! Data:', foundData[0]);
  } else {
    console.error('❌ OTP TIDAK DITEMUKAN. Kemungkinan penyebab:');
    console.error('   1. Tabel otp_codes tidak ada atau salah kolom.');
    console.error('   2. Format expired_at salah.');
    console.error('   3. OTP sudah kadaluarsa (ini tidak mungkin untuk tes).');
    console.error('   4. Perbedaan waktu antara server dan Supabase.');
  }

  console.log('\n--- Diagnostik Selesai ---');
}

runDiagnostic().catch(console.error);
