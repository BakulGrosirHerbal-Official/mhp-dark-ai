const express = require('express');
const router = express.Router();
const { dbDump } = require('../controllers/dbdumpController');

router.post('/dbdump', async (req, res) => {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: 'URL required' });
    try {
        const result = await dbDump(url);
        res.json({ status: 'DBDUMP_COMPLETED', ...result });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

module.exports = router;
