const express = require('express');
const router = express.Router();
const { dumpController } = require('../controllers/dumpController');

router.post('/', dumpController);
router.post('/read', dumpController);

module.exports = router;
