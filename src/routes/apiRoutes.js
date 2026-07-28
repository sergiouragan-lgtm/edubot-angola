// ── CONTEÚDOS ──────────────────────────────────────────
const express = require('express');
const { protect } = require('../middleware/auth');
const Conteudo = require('../models/Conteudo');
const { Quiz, Tentativa } = require('../models/Quiz');
const Pagamento = require('../models/Pagamento');
const Aluno = require('../models/Aluno');
const { enviarLicao } = require('../services/whatsappService');

// ─── CONTEÚDOS ───
const conteudosRouter = express.Router();
conteudosRouter.use(protect);

conteudosRouter.get('/', async (req, res) => {
  try {
    const { classe, materia } = req.query;
    const filtro = { ativo: true };
    if (classe) filtro.classe = classe;
    if (materia) filtro.materia = materia;
    const conteudos = await Conteudo.find(filtro).sort({ classe: 1, materia: 1, ordem: 1 });
    res.json({ total: conteudos.length, conteudos });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

conteudosRouter.post('/', async (req, res) => {
  try {
    const conteudo = await Conteudo.create(req.body);
    res.status(201).json({ message: 'Lição criada.', conteudo });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

conteudosRouter.put('/:id', async (req, res) => {
  try {
    const conteudo = await Conteudo.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!conteudo) return res.status(404).json({ error: 'Lição não encontrada.' });
    res.json({ conteudo });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

conteudosRouter.delete('/:id', async (req, res) => {
  try {
    await Conteudo.findByIdAndUpdate(req.params.id, { ativo: false });
    res.json({ message: 'Lição removida.' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Enviar lição a aluno específico
conteudosRouter.post('/:id/enviar/:alunoId', async (req, res) => {
  try {
    const [licao, aluno] = await Promise.all([
      Conteudo.findById(req.params.id),
      Aluno.findById(req.params.alunoId)
    ]);
    if (!licao || !aluno) return res.status(404).json({ error: 'Lição ou aluno não encontrado.' });
    await enviarLicao(aluno.whatsapp, { ...licao.toObject(), classe: aluno.classe });
    licao.stats.totalEnviados += 1;
    await licao.save();
    res.json({ message: 'Lição enviada.' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ─── QUIZZES ───
const quizzesRouter = express.Router();
quizzesRouter.use(protect);

quizzesRouter.get('/', async (req, res) => {
  try {
    const { classe, materia } = req.query;
    const filtro = {};
    if (classe) filtro.classe = classe;
    if (materia) filtro.materia = materia;
    const quizzes = await Quiz.find(filtro).sort({ createdAt: -1 });
    res.json({ total: quizzes.length, quizzes });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

quizzesRouter.post('/', async (req, res) => {
  try {
    const quiz = await Quiz.create(req.body);
    res.status(201).json({ message: 'Quiz criado.', quiz });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

quizzesRouter.put('/:id', async (req, res) => {
  try {
    const quiz = await Quiz.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ quiz });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

quizzesRouter.get('/:id/tentativas', async (req, res) => {
  try {
    const tentativas = await Tentativa.find({ quiz: req.params.id })
      .populate('aluno', 'nome classe')
      .sort({ createdAt: -1 });
    res.json({ total: tentativas.length, tentativas });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ─── PAGAMENTOS ───
const pagamentosRouter = express.Router();
pagamentosRouter.use(protect);

pagamentosRouter.get('/', async (req, res) => {
  try {
    const { estado, mes } = req.query;
    const filtro = {};
    if (estado) filtro.estado = estado;
    if (mes) filtro.mesReferencia = mes;
    const pagamentos = await Pagamento.find(filtro)
      .populate('aluno', 'nome whatsapp plano')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ total: pagamentos.length, pagamentos });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

pagamentosRouter.post('/', async (req, res) => {
  try {
    const { alunoId, valor, plano, metodo, referencia, mesReferencia } = req.body;
    if (!alunoId || !valor || !metodo)
      return res.status(400).json({ error: 'Aluno, valor e método são obrigatórios.' });

    const pagamento = await Pagamento.create({
      aluno: alunoId, valor, plano, metodo, referencia,
      mesReferencia: mesReferencia || new Date().toISOString().slice(0, 7),
      estado: 'Confirmado',
      confirmaadoPor: req.admin._id
    });

    // Actualizar estado do aluno
    await Aluno.findByIdAndUpdate(alunoId, {
      estado: 'Activo',
      'pagamento.ultimoPagamento': new Date(),
      'pagamento.proximoVencimento': new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      'pagamento.emAtraso': false
    });

    res.status(201).json({ message: 'Pagamento registado.', pagamento });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

pagamentosRouter.get('/resumo', async (req, res) => {
  try {
    const mesAtual = new Date().toISOString().slice(0, 7);
    const [totalMes, totalAlunos, emAtraso] = await Promise.all([
      Pagamento.aggregate([
        { $match: { mesReferencia: mesAtual, estado: 'Confirmado' } },
        { $group: { _id: null, total: { $sum: '$valor' }, count: { $sum: 1 } } }
      ]),
      Aluno.countDocuments({ estado: 'Activo' }),
      Aluno.countDocuments({ 'pagamento.emAtraso': true })
    ]);

    res.json({
      receitaMensal: totalMes[0]?.total || 0,
      pagamentosRecebidos: totalMes[0]?.count || 0,
      totalAlunos,
      emAtraso
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ─── DASHBOARD ───
const dashboardRouter = express.Router();
dashboardRouter.use(protect);

dashboardRouter.get('/stats', async (req, res) => {
  try {
    const mesAtual = new Date().toISOString().slice(0, 7);

    const [
      totalAlunos, alunosAtivos, alunosEmAtraso,
      porClasse, porPlano, receitaMes, top5
    ] = await Promise.all([
      Aluno.countDocuments(),
      Aluno.countDocuments({ estado: 'Activo' }),
      Aluno.countDocuments({ 'pagamento.emAtraso': true }),
      Aluno.aggregate([{ $group: { _id: '$classe', total: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
      Aluno.aggregate([{ $group: { _id: '$plano', total: { $sum: 1 } } }]),
      Pagamento.aggregate([
        { $match: { mesReferencia: mesAtual, estado: 'Confirmado' } },
        { $group: { _id: null, total: { $sum: '$valor' } } }
      ]),
      Aluno.find({ estado: 'Activo' })
        .sort({ 'progresso.pontos': -1 })
        .limit(5)
        .select('nome classe progresso.pontos progresso.mediaQuizzes')
    ]);

    res.json({
      kpis: {
        totalAlunos,
        alunosAtivos,
        alunosEmAtraso,
        receitaMensal: receitaMes[0]?.total || 0
      },
      porClasse,
      porPlano,
      ranking: top5
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = { conteudosRouter, quizzesRouter, pagamentosRouter, dashboardRouter };
