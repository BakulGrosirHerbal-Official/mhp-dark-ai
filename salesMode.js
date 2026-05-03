// ========================================
// SALES MODE - MADU HITAM PERKASA (MHP)
// IKLAN LENGKAP + LINK SHOPEE + PROMO
// ========================================

const SHOPEE_LINK = "https://shopee.co.id/bakulgrosirherbal";
const BRAND_NAME = "Madu Hitam Perkasa (MHP)";

const iklan = {
    headline: "🔥 *MADU HITAM PERKASA* 🔥",
    subheadline: "Herbal Premium untuk Vitalitas Pria Sejati",
    volume: "250ml",
    hargaNormal: "Rp 100.000",
    hargaPromo: "Rp 80.000",
    diskon: "DISKON 20%",
    shopee: SHOPEE_LINK,
    
    komposisi: [
        "🍯 Madu Murni Akasia",
        "🌿 Pasak Bumi Bubuk",
        "👑 Royal Jelly",
        "💜 Purwaceng Bubuk",
        "🖤 Habbatussauda",
        "🌱 Tribulus Bubuk",
        "💛 Kunyit Bubuk",
        "🌿 Ginseng Bubuk",
        "🧡 Jahe Merah",
        "🤍 Bawang Tunggal"
    ],
    
    khasiat: [
        "💪 Meningkatkan Stamina Pria",
        "🔥 Meningkatkan Gairah Seksual",
        "🍆 Mengatasi Impotensi & Lemah Syahwat",
        "💦 Meningkatkan Kualitas Sperma",
        "🩸 Menurunkan Gula Darah",
        "⏱️ Ereksi Lebih Keras & Tahan Lama",
        "✅ Aman Tanpa Efek Samping",
        "🎯 Memperlama Durasi Hubungan",
        "👴 Usia 50+ Tetap Perkasa",
        "❤️ Hubungan Lebih Harmonis"
    ],
    
    caraPakai: [
        "🥄 Minum 2-3 sendok makan",
        "⏰ 40-60 menit sebelum berhubungan",
        "☕ Bisa dicampur air hangat, teh, jahe, atau madu",
        "🌅 Alternatif: 2 sendok pagi + 3 sendok malam"
    ],
    
    testimoni: [
        "⭐ \"Istri saya puas, hubungan jadi lebih lama!\" - Bpk. Rudi, 45 th",
        "⭐ \"Awalnya ragu, sekarang langganan!\" - Bpk. Hendra, 38 th",
        "⭐ \"Di usia 50+, rasanya seperti umur 30 lagi!\" - Bpk. Ahmad, 52 th"
    ],
    
    garansi: [
        "✅ 100% Herbal Alami",
        "✅ BPOM & Halal",
        "✅ Uang Kembali Jika Produk Rusak",
        "✅ Pengiriman Cepat & Rapi (Privasi Terjaga)"
    ]
};

// Keyword SPESIFIK MHP
const keywords = [
    'madu hitam perkasa',
    'madu hitam',
    'madu',
    'obat kuat',
    'jamu kuat',
    'jamu herbal',
    'vitalitas pria',
    'lemah syahwat',
    'impotensi',
    'ereksi lembek',
    'cepat keluar',
    'ejakulasi dini',
    'disfungsi ereksi',
    'pasak bumi',
    'purwaceng'
];

function isSalesQuestion(message) {
    const lowerMsg = message.toLowerCase();
    
    // Deteksi niat BELI/TANYA SERIUS (bukan sekadar nyebut kata)
    const buyingIntent = [
        'beli madu dimana', 'pesan madu dimana', 'order madu dimana',
'harga madu',
'harga berapa', 'stok berapa', 'apa ada promo', 'apa ada diskon',
 'testimoni madu', 'review pembeli', 'apa ada efek samping',                             
'komposisi madu', 'bahan herbal apa aja',
'khasiat madu', 'manfaat madu', 'cara pakai madu', 'aturan minum'
    ];
    
    const hasBuyingIntent = buyingIntent.some(intent => lowerMsg.includes(intent));
    
    // Keyword produk (hanya trigger kalau ada niat beli)
    const productKeywords = [
        'madu hitam perkasa', 'mhp', 'madu hitam',
        'obat kuat', 'jamu kuat', 'vitalitas pria',
        'lemah syahwat', 'impotensi', 'ereksi'
    ];
    
    const hasProductMention = productKeywords.some(keyword => lowerMsg.includes(keyword));
    
    // HARUS ada niat beli ATAU pertanyaan spesifik
    return hasProductMention && hasBuyingIntent;
}
function getSalesResponse(message) {
    const lowerMsg = message.toLowerCase();
    
    // ========== IKLAN LENGKAP ==========
    if (lowerMsg.includes('iklan') || lowerMsg.includes('promo') || lowerMsg.includes('diskon')) {
        return `${iklan.headline}\n${iklan.subheadline}\n\n` +
               `💰 *HARGA PROMO:* ~~${iklan.hargaNormal}~~ → *${iklan.hargaPromo}* (${iklan.diskon})\n\n` +
               `📦 Volume: ${iklan.volume}\n\n` +
               `✨ *KHASIAT UTAMA:*\n${iklan.khasiat.slice(0, 5).map(k => k).join('\n')}\n\n` +
               `🛒 *BELI SEKARANG:*\n${SHOPEE_LINK}\n\n` +
               `🎁 *GARANSI:*\n${iklan.garansi.map(g => g).join('\n')}`;
    }
    
    // ========== KOMPOSISI ==========
    if (lowerMsg.includes('komposisi') || lowerMsg.includes('bahan')) {
        return `🌿 *KOMPOSISI ${BRAND_NAME}* 🌿\n\n` +
               `${iklan.komposisi.join('\n')}\n\n` +
               `✅ 100% Herbal Alami - Tanpa Efek Samping\n\n` +
               `🛒 *Pesan Sekarang:* ${SHOPEE_LINK}`;
    }
    
    // ========== KHASIAT / MANFAAT ==========
    if (lowerMsg.includes('khasiat') || lowerMsg.includes('manfaat')) {
        return `💪 *KHASIAT ${BRAND_NAME}* 💪\n\n` +
               `${iklan.khasiat.join('\n')}\n\n` +
               `🔥 *HARGA PROMO:* ${iklan.hargaPromo} (${iklan.diskon})\n\n` +
               `🛒 *Beli Resmi:* ${SHOPEE_LINK}`;
    }
    
    // ========== CARA PAKAI ==========
    if (lowerMsg.includes('cara pakai') || lowerMsg.includes('aturan') || lowerMsg.includes('dosis')) {
        return `🥄 *CARA PAKAI ${BRAND_NAME}* 🥄\n\n` +
               `${iklan.caraPakai.join('\n')}\n\n` +
               `💡 *Tips:* Lakukan pemanasan bersama pasangan untuk hasil maksimal!\n\n` +
               `🛒 *Dapatkan Sekarang:* ${SHOPEE_LINK}`;
    }
    
    // ========== HARGA / BELI ==========
    if (lowerMsg.includes('harga') || lowerMsg.includes('beli') || lowerMsg.includes('order') || lowerMsg.includes('pesan')) {
        return `🛍️ *${BRAND_NAME} - PROMO TERBATAS!* 🛍️\n\n` +
               `💰 Harga Normal: ~~${iklan.hargaNormal}~~\n` +
               `🔥 Harga Promo: *${iklan.hargaPromo}* (${iklan.diskon})\n` +
               `📦 Volume: ${iklan.volume}\n\n` +
               `✨ *Mengapa Harus MHP?*\n` +
               `• ${iklan.khasiat[0]}\n` +
               `• ${iklan.khasiat[1]}\n` +
               `• ${iklan.khasiat[2]}\n\n` +
               `🎁 *GARANSI:*\n${iklan.garansi.join('\n')}\n\n` +
               `🛒 *BELI SEKARANG:*\n${SHOPEE_LINK}`;
    }
    
    // ========== TESTIMONI ==========
    if (lowerMsg.includes('testimoni') || lowerMsg.includes('review') || lowerMsg.includes('pengalaman')) {
        return `⭐ *TESTIMONI PELANGGAN ${BRAND_NAME}* ⭐\n\n` +
               `${iklan.testimoni.join('\n\n')}\n\n` +
               `💪 *Buktikan Sendiri!*\n\n` +
               `🛒 *Pesan Sekarang:* ${SHOPEE_LINK}`;
    }
    
    // ========== GARANSI / KEAMANAN ==========
    if (lowerMsg.includes('garansi') || lowerMsg.includes('efek samping') || lowerMsg.includes('aman')) {
        return `✅ *${BRAND_NAME} - AMAN & TERPERCAYA* ✅\n\n` +
               `${iklan.garansi.join('\n')}\n\n` +
               `🔒 Privasi pembeli terjaga (kemasan polos)\n\n` +
               `🛒 *Beli Resmi:* ${SHOPEE_LINK}`;
    }
    
    // ========== DEFAULT (IKLAN SINGKAT) ==========
    return `🍯 *${BRAND_NAME}* 🍯\n` +
           `${iklan.subheadline}\n\n` +
           `✨ *Khasiat Utama:*\n` +
           `${iklan.khasiat.slice(0, 3).map(k => `• ${k}`).join('\n')}\n\n` +
           `🥄 *Cara Pakai:* ${iklan.caraPakai[0]}\n\n` +
           `💰 *Harga Promo:* ${iklan.hargaPromo} (${iklan.diskon})\n\n` +
           `🛒 *BELI SEKARANG:*\n${SHOPEE_LINK}`;
}

function getRandomSalesTip() {
    const tips = [
        `💡 Minum ${BRAND_NAME} 40-60 menit sebelum berhubungan untuk hasil maksimal!`,
        `💡 Campurkan ${BRAND_NAME} dengan air hangat atau teh jahe agar lebih nikmat!`,
        `💡 Rutin olahraga + ${BRAND_NAME} = stamina prima!`,
        `💡 ${BRAND_NAME} aman untuk penderita diabetes karena 100% herbal!`,
        `💡 Beli ${BRAND_NAME} hanya di Shopee resmi untuk jaminan keaslian!`
    ];
    return tips[Math.floor(Math.random() * tips.length)];
}
// ========== MENU INTERAKTIF ==========
function getInteractiveMenu() {
    return `🛍️ *${BRAND_NAME} - MENU INTERAKTIF* 🛍️\n\n` +
           `Silakan pilih informasi yang kamu butuhkan:\n\n` +
           `🔥 */mhp promo* - Lihat promo terbaru\n` +
           `🌿 */mhp bahan* - Komposisi herbal\n` +
           `💪 */mhp khasiat* - Manfaat lengkap\n` +
           `🥄 */mhp cara* - Cara pakai\n` +
           `💰 */mhp harga* - Harga & cara beli\n` +
           `⭐ */mhp testimoni* - Testimoni pelanggan\n` +
           `✅ */mhp garansi* - Jaminan keamanan\n\n` +
           `🛒 *BELI SEKARANG:*\n${SHOPEE_LINK}`;
}

// ========== KARTU PRODUK ==========
function getProductCard() {
    return `╔══════════════════════╗\n` +
           `║   🍯 ${BRAND_NAME}   ║\n` +
           `╠══════════════════════╣\n` +
           `║ 💰 ${iklan.hargaPromo}        ║\n` +
           `║ 📦 ${iklan.volume}            ║\n` +
           `║ ⭐ ${iklan.diskon}         ║\n` +
           `║ 🚀 Siap Kirim       ║\n` +
           `║ 🔒 Privasi Aman     ║\n` +
           `╚══════════════════════╝\n\n` +
           `🛒 *ORDER:* ${SHOPEE_LINK}`;
}

// ========== RESPON CEPAT ==========
function getQuickResponse(message) {
    const lowerMsg = message.toLowerCase();
    
    if (lowerMsg.includes('/mhp') || lowerMsg.includes('menu mhp')) {
        return getInteractiveMenu();
    }
    
    if (lowerMsg.includes('promo') || lowerMsg.includes('diskon')) {
        return `🔥 *PROMO TERBATAS!* 🔥\n\n${getProductCard()}\n\n${iklan.khasiat.slice(0, 3).join('\n')}`;
    }
    
    if (lowerMsg.includes('bahan') || lowerMsg.includes('komposisi')) {
        return `🌿 *BAHAN ALAMI ${BRAND_NAME}*\n\n${iklan.komposisi.join('\n')}\n\n✅ Tanpa bahan kimia berbahaya!`;
    }
    
    if (lowerMsg.includes('khasiat') || lowerMsg.includes('manfaat')) {
        return `💪 *${iklan.khasiat.length} KHASIAT UTAMA*\n\n${iklan.khasiat.map((k, i) => `${i+1}. ${k}`).join('\n')}`;
    }
    
    if (lowerMsg.includes('cara') || lowerMsg.includes('dosis')) {
        return `🥄 *CARA PAKAI*\n\n${iklan.caraPakai.map((c, i) => `${i+1}. ${c}`).join('\n')}`;
    }
    
    if (lowerMsg.includes('harga') || lowerMsg.includes('beli')) {
        return getProductCard();
    }
    
    if (lowerMsg.includes('testimoni')) {
        return `⭐ *KATA MEREKA*\n\n${iklan.testimoni.join('\n\n')}\n\n💪 Buktikan sendiri!`;
    }
    
    if (lowerMsg.includes('garansi')) {
        return `✅ *JAMINAN KAMI*\n\n${iklan.garansi.join('\n')}`;
    }
    
    // Default
    return getInteractiveMenu();
}
module.exports = {
    SHOPEE_LINK,
    BRAND_NAME,
    isSalesQuestion,
    getSalesResponse,
    getRandomSalesTip,
    getInteractiveMenu,
    getProductCard,
    getQuickResponse
};	
