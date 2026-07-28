// routes/webhook.js
const express = require('express');
const router = express.Router();
const { processarMensagem } = require('../controllers/botController');

// Verificação do webhook — a Meta chama isto uma vez, ao configurares o webhook no painel
router.get('/whatsapp', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

router.post('/whatsapp', processarMensagem);

module.exports = router;
