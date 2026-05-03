const express = require('express');
const axios = require('axios');
const fs = require('fs');
const router = express.Router();

router.post('/dork', async (req, res) => {
    let dork = req.body?.dork || req.query.dork;
    let num = parseInt(req.body?.num || req.query.num) || 50;

    if (!dork) return res.status(400).json({ error: 'Isi dorknya!' });

    console.log(`🔥 [DDG] Mencari: "${dork}"`);

    try {
        // URL yang benar untuk DuckDuckGo Lite dengan query
        const ddgUrl = `https://lite.duckduckgo.com/lite/?q=${encodeURIComponent(dork)}&v=l`;
        
        const response = await axios.get(ddgUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0',
                'Accept': 'text/html',
                'Accept-Language': 'en-US,en;q=0.9',
                'Cache-Control': 'no-cache'
            },
            timeout: 15000
        });

        const html = response.data;
        
        // Simpan untuk debugging
        fs.writeFileSync('/sdcard/download/ddg_debug.html', html);
        console.log('📄 HTML disimpan (', html.length, 'bytes)');
        
        const links = new Set();
        
        // Cari semua link yang mengandung uddg=
        const regex = /uddg=([^&"\s]+)/g;
        let match;
        while ((match = regex.exec(html)) !== null) {
            try {
                const decoded = decodeURIComponent(match[1]);
                if (decoded.startsWith('http') && !decoded.includes('duckduckgo.com')) {
                    links.add(decoded);
                }
            } catch(e) {}
        }

        console.log(`🔗 Link ditemukan: ${links.size}`);

        const results = [...links].slice(0, num);

        res.json({
            success: results.length > 0,
            query: dork,
            total: results.length,
            results: results
        });

    } catch (e) {
        console.error('❌ DDG scrape error:', e.message);
        res.json({ success: false, query: dork, total: 0, results: [] });
    }
});

module.exports = router;
