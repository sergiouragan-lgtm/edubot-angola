// =============================================
// EDUBOT ANGOLA — SERVIDOR PRINCIPAL
// =============================================
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/database');
const { startScheduler } = require('./jobs/scheduler');

const app = express();

// --- CONEXÃO À BASE DE DADOS ---
connectDB();

// --- MIDDLEWARES DE SEGURANÇA ---
app.use(helmet());
app.use(cors({ origin: process.env.APP_URL || '*', credentials: true }));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// --- RATE LIMIT GLOBAL ---
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 200,
  message: { error: 'Demasiados pedidos. Tenta novamente em 15 minutos.' }
});
app.use('/api/', limiter);

// --- RATE LIMIT PARA WEBHOOK (mais permissivo) ---
const webhookLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 500
});
app.use('/webhook/', webhookLimiter);

// --- ROTAS ---
app.use('/api/auth',       require('./routes/auth'));
app.use('/api/alunos',     require('./routes/alunos'));
app.use('/api/conteudos',  require('./routes/conteudos'));
app.use('/api/quizzes',    require('./routes/quizzes'));
app.use('/api/pagamentos', require('./routes/pagamentos'));
app.use('/api/dashboard',  require('./routes/dashboard'));
app.use('/webhook',        require('./routes/webhook'));

// --- ROTA DE SAÚDE ---
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    app: process.env.APP_NAME,
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV
  });
});

// --- ROTA 404 ---
app.use((req, res) => {
  res.status(404).json({ error: 'Rota não encontrada.' });
});

// --- HANDLER DE ERROS GLOBAL ---
app.use((err, req, res, next) => {
  console.error('❌ Erro:', err.message);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production'
      ? 'Erro interno do servidor.'
      : err.message
  });
});

// --- INICIAR SERVIDOR ---
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🤖 EduBot Angola — Servidor iniciado`);
  console.log(`📡 Porta: ${PORT}`);
  console.log(`🌍 Ambiente: ${process.env.NODE_ENV}`);
  console.log(`📚 API: http://localhost:${PORT}/api`);
  console.log(`💚 Health: http://localhost:${PORT}/health\n`);

  // Iniciar agendador de lições
  startScheduler();
});

module.exports = app;
