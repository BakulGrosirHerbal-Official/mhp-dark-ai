const express = require('express');
const router = express.Router();
const fdw = require('../controllers/fdwController');

// Middleware user
function getUserId(req, res, next) {
    req.userId = req.session?.userAccount?.id || 'anonymous';
    next();
}

router.use(getUserId);

// Tambah koneksi
router.post('/add', async (req, res) => {
    const { name, type, host, port, database, username, password } = req.body;
    const result = await fdw.addConnection(req.userId, name, type, host, port, database, username, password);
    res.json(result);
});

// Lihat semua koneksi
router.get('/list', async (req, res) => {
    const result = await fdw.listConnections(req.userId);
    res.json(result);
});

// Hapus koneksi
router.delete('/remove/:name', async (req, res) => {
    const result = await fdw.removeConnection(req.userId, req.params.name);
    res.json(result);
});

// Eksekusi query
router.post('/query', async (req, res) => {
    const { connection, query } = req.body;
    const result = await fdw.executeQuery(req.userId, connection, query);
    res.json(result);
});

module.exports = router;
