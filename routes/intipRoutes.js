const express = require('express');
const router = express.Router();
const { intipSource } = require('../controllers/intipController');

router.post('/intip', async (req, res) => {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: 'URL diperlukan!' });
    try {
        const result = await intipSource(url);
        res.json(result);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

module.exports = router;
