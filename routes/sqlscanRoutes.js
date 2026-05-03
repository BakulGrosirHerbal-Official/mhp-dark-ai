const express = require('express');
const router = express.Router();
const { sqlscanController } = require('../controllers/sqlscanController');

router.post('/', sqlscanController);

module.exports = router;
