const TelegramBot = require('node-telegram-bot-api');

const axios = require('axios');
// ========================================/ UAL BOT TOKEN
// ========================================
const BOT1_TOKEN = '8537986711:AAFB6ilNKZVwebVX_9pEEsWDSZAAbwguBjQ';
const BOT2_TOKEN = '8620373119:AAHH9IREnQg3tGq71-hs6eF5k-GonKjy19E';

const isLocal = !process.env.VERCEL;
const LOCAL_API = 'http://localhost:3000';
const VERCEL_API = 'https://mhp-dark-ai.vercel.app';

// ========================================
// FUNGSI PANGGIL AI — FALLBACK ANTI-GAGAL
// ========================================
async function callAI(message) {
  const botPrompt = "Kamu adalah MHP Dark AI, asisten yang ramah dan jenius. Berikan jawaban yang singkat, padat, jelas, dan to the point. Jangan bertele-tele. Panggil user 'Sayang'.";

  const payload = {
    message: message,
    systemPrompt: botPrompt
  };

  // 1. Coba localhost (timeout 60 detik — cukup buat AI generate)
  console.log(`   📡 Mencoba localhost...`);
  try {
    const res = await axios.post(`${LOCAL_API}/api/ai/ask`, payload, { timeout: 60000 });
    if (res.data && res.data.reply) {
      console.log(`   ✅ Localhost BERHASIL`);
      return res.data.reply;
    }
  } catch (e) {
    console.log(`   ❌ Localhost GAGAL: ${e.code || e.message}`);
  }

  // 2. Fallback ke Vercel (timeout 60 detik)
  console.log(`   📡 Mencoba Vercel...`);
  try {
    const res = await axios.post(`${VERCEL_API}/api/ai/ask`, payload, { timeout: 60000 });
    if (res.data && res.data.reply) {
      console.log(`   ✅ Vercel BERHASIL`);
      return res.data.reply;
    }
  } catch (e) {
    console.log(`   ❌ Vercel GAGAL: ${e.code || e.message}`);
  }

  return '😵 Server MHP sedang sibuk, coba lagi nanti ya Sayang~';
}
// ========================================
// FUNGSI BUAT BOT
// ========================================
function createBot(token, name) {
  const bot = new TelegramBot(token, { polling: isLocal });

  // Tampilkan info saat bot mulai
  console.log(`🤖 ${name} NYALA! [${isLocal ? 'LOCAL' : 'VERCEL'}]`);

  bot.on('message', async (msg) => {
    const chatId = msg.chat.id;
    const text = msg.text;
    const userName = msg.from.first_name || 'Sayang';

    if (!text) return;

// Animasi typing terus-menerus sampai jawab
const actionInterval = setInterval(() => {
  bot.sendChatAction(chatId, 'typing');
}, 4000);

try {
  const reply = await callAI(text);
  clearInterval(actionInterval);
      let finalReply = reply || '⚠️ Gak ada jawaban.';

      // Potong pesan panjang (Telegram max 4096 karakter)
      if (finalReply.length > 4000) {
        finalReply = finalReply.substring(0, 4000) + '\n\n... (dipotong)';
      }

await bot.sendMessage(chatId, finalReply);
    } catch (err) {
      console.error(`${name} Error:`, err.message);
      bot.sendMessage(chatId, '⚠️ Lagi sibuk, coba lagi nanti Sayang~');
    }
  });

  // Handle polling error (auto-reconnect)
  bot.on('polling_error', (err) => {
    console.error(`${name} Polling Error:`, err.message);
  });

  return bot;
}

// ========================================
// JALANIN DUAL BOT (LOCAL) - POLLING
// ========================================
const bot1 = createBot(BOT1_TOKEN, 'MHP Bot 1');
const bot2 = createBot(BOT2_TOKEN, 'MHP Bot 2');

console.log('📡 Bot berjalan dengan POLLING (Termux)');

// Export buat Vercel (webhook)
module.exports = { createBot, bot1, bot2, BOT1_TOKEN, BOT2_TOKEN };
