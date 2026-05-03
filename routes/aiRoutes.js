const express = require('express');
const router = express.Router();
const { handleChatStream } = require('../controllers/darkaiModel');

router.post('/ai/ask', async (req, res) => {
    const { message } = req.body;
    if (!message) return res.status(400).json({ success: false, error: 'Pesan kosong' });

    try {
        let fullReply = '';
        const stream = await handleChatStream(message, [], [], {});

        for await (const chunk of stream) {
            fullReply += chunk.text();
        }

        if (!fullReply) fullReply = '⚠️ Gak ada jawaban, coba lagi Sayang.';
        res.json({ success: true, reply: fullReply });
    } catch (err) {
        console.error('AI Error:', err.message);
        res.status(500).json({ success: false, error: err.message });
    }
});

module.exports = router;
