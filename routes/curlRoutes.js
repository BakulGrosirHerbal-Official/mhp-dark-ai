const express = require('express');
const router = express.Router();
const { curlRequest, checkApiKey, uploadFile, downloadFile } = require('../controllers/curlController');

router.post('/request', curlRequest);
router.post('/check-key', checkApiKey);
router.post('/upload', uploadFile);
router.post('/download', downloadFile);

module.exports = router;
