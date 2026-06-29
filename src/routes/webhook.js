// routes/webhook.js
const express = require('express');
const router = express.Router();
const { processarMensagem } = require('../controllers/botController');

router.post('/whatsapp', processarMensagem);

module.exports = router;
