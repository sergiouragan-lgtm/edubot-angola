const express = require('express');
const router = express.Router();
const Aluno = require('../models/Aluno');
const Pagamento = require('../models/Pagamento');
const { protect } = require('../middleware/auth');
const { enviarMensagem, enviarLembretePagamento } = require('../services/whatsappService');

// Todos os endpoints protegidos
router.use(protect);

// GET /api/alunos — listar com filtros
router.get('/', async (req, res) => {
  try {
    const { classe, plano, estado, q } = req.query;
    const filtro = {};
    if (classe) filtro.classe = classe;
    if (plano) filtro.plano = plano;
    if (estado) filtro.estado = estado;
    if (q) filtro.$or = [
      { nome: { $regex: q, $options: 'i' } },
      { whatsapp: { $regex: q, $options: 'i' } }
    ];

    const alunos = await Aluno.find(filtro).sort({ createdAt: -1 });
    res.json({ total: alunos.length, alunos });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/alunos/:id
router.get('/:id', async (req, res) => {
  try {
    const aluno = await Aluno.findById(req.params.id);
    if (!aluno) return res.status(404).json({ error: 'Aluno não encontrado.' });
    res.json({ aluno });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/alunos — criar aluno manualmente
router.post('/', async (req, res) => {
  try {
    const { nome, whatsapp, classe, plano, materias, encarregado, pagamento } = req.body;
    if (!nome || !whatsapp || !classe || !plano)
      return res.status(400).json({ error: 'Nome, WhatsApp, classe e plano são obrigatórios.' });

    const existe = await Aluno.findOne({ whatsapp });
    if (existe) return res.status(409).json({ error: 'Já existe um aluno com este WhatsApp.' });

    const aluno = await Aluno.create({
      nome, whatsapp, classe, plano,
      materias: materias || ['Matemática'],
      encarregado,
      pagamento: {
        metodo: pagamento?.metodo || 'Multicaixa',
        proximoVencimento: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      }
    });

    // Enviar boas-vindas
    try {
      await enviarMensagem(aluno.whatsapp,
        `🎉 *Bem-vindo ao EduBot Angola, ${aluno.nome.split(' ')[0]}!*\n\n` +
        `A tua conta foi criada com sucesso.\n` +
        `📚 ${aluno.classe}ª Classe · Plano ${aluno.plano}\n\n` +
        `Escreve *OLA* para começar a estudar! 📖`);
    } catch (e) { /* não bloquear se WhatsApp falhar */ }

    res.status(201).json({ message: 'Aluno criado com sucesso.', aluno });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/alunos/:id — actualizar
router.put('/:id', async (req, res) => {
  try {
    const aluno = await Aluno.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!aluno) return res.status(404).json({ error: 'Aluno não encontrado.' });
    res.json({ message: 'Aluno actualizado.', aluno });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/alunos/:id — suspender (soft delete)
router.delete('/:id', async (req, res) => {
  try {
    const aluno = await Aluno.findByIdAndUpdate(req.params.id, { estado: 'Cancelado', ativo: false }, { new: true });
    if (!aluno) return res.status(404).json({ error: 'Aluno não encontrado.' });
    res.json({ message: 'Aluno cancelado.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/alunos/:id/mensagem — enviar WhatsApp manual
router.post('/:id/mensagem', async (req, res) => {
  try {
    const aluno = await Aluno.findById(req.params.id);
    if (!aluno) return res.status(404).json({ error: 'Aluno não encontrado.' });
    const { texto } = req.body;
    if (!texto) return res.status(400).json({ error: 'Texto é obrigatório.' });
    await enviarMensagem(aluno.whatsapp, texto);
    res.json({ message: 'Mensagem enviada.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/alunos/:id/lembrete-pagamento
router.post('/:id/lembrete-pagamento', async (req, res) => {
  try {
    const aluno = await Aluno.findById(req.params.id);
    if (!aluno) return res.status(404).json({ error: 'Aluno não encontrado.' });
    const valores = { Basico: 3000, Standard: 6000, Premium: 12000 };
    await enviarLembretePagamento(aluno.whatsapp, aluno.nome, valores[aluno.plano], aluno.plano);
    res.json({ message: 'Lembrete enviado.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
