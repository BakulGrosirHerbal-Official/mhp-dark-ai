const express = require('express');
const router = express.Router();
const { bruteDirectory } = require('../controllers/scanController');

router.post('/brute-directory', async (req, res) => {
    const { url, threads = 10 } = req.body;
    if (!url) return res.status(400).json({ error: 'Masukkan URL target!' });

    try {
        const result = await bruteDirectory(url, null, threads);
        res.json({
            status: 'SCAN_COMPLETED',
            ...result
        });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Endpoint untuk scan dengan custom wordlist (optional)
router.post('/brute-custom', async (req, res) => {
    const { url, wordlist } = req.body;
    if (!url) return res.status(400).json({ error: 'Masukkan URL target!' });

    try {
        // Simpan wordlist sementara
        const fs = require('fs');
        const path = require('path');
        const tempFile = path.join(__dirname, '../wordlists/temp_custom.txt');
        fs.writeFileSync(tempFile, wordlist.join('\n'));
        
        const result = await bruteDirectory(url, tempFile, 10);
        fs.unlinkSync(tempFile); // Hapus file temp
        
        res.json({
            status: 'SCAN_COMPLETED',
            ...result
        });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

module.exports = router;
