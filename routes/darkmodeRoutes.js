const express = require('express');
const router = express.Router();
const { getDarkResponse, activateDarkmode } = require('../controllers/darkmodeController');

router.post('/activate', (req, res) => {
    res.json(activateDarkmode());
});

router.post('/query', (req, res) => {
    const { query } = req.body;
    if (!query) return res.status(400).json({ error: 'Query required' });
    const response = getDarkResponse(query);
    res.json(response);
});

module.exports = router;
