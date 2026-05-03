const express = require('express');
const router = express.Router();
const { getAPIKeys, addAPIKey, setDefaultKey, deleteAPIKey, getUserSettings, savePrompt, saveModel } = require('../controllers/settingController');

function getUserId(req, res, next) {
    const userId = req.session?.userAccount?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });
    req.userId = userId;
    next();
}

// GET semua API keys
router.get('/api-keys', getUserId, async (req, res) => {
    const result = await getAPIKeys(req.userId);
    if (result.error) return res.status(500).json(result);
    res.json(result);
});

// POST tambah API key
router.post('/api-keys', getUserId, async (req, res) => {
    const { name, api_key, provider } = req.body;
    const result = await addAPIKey(req.userId, name, api_key, provider);
    if (result.error) return res.status(500).json(result);
    res.json(result);
});

// PUT set default key
router.put('/api-keys/:id/default', getUserId, async (req, res) => {
    const result = await setDefaultKey(req.userId, req.params.id);
    if (result.error) return res.status(500).json(result);
    res.json(result);
});

// DELETE hapus key
router.delete('/api-keys/:id', getUserId, async (req, res) => {
    const result = await deleteAPIKey(req.userId, req.params.id);
    if (result.error) return res.status(500).json(result);
    res.json(result);
});

// GET setting (prompt & model)
router.get('/current', getUserId, async (req, res) => {
    const result = await getUserSettings(req.userId);
    if (result.error) return res.status(500).json(result);
    res.json(result);
});

// POST simpan prompt
router.post('/prompt', getUserId, async (req, res) => {
    const result = await savePrompt(req.userId, req.body.system_instruction);
    if (result.error) return res.status(500).json(result);
    res.json(result);
});

// POST simpan model
router.post('/model', getUserId, async (req, res) => {
    const result = await saveModel(req.userId, req.body.model);
    if (result.error) return res.status(500).json(result);
    res.json(result);
});

module.exports = router;
