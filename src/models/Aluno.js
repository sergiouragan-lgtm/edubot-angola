const mongoose = require('mongoose');

const alunoSchema = new mongoose.Schema({
  nome: { type: String, required: true, trim: true },
  whatsapp: { type: String, required: true, unique: true, trim: true },
  classe: {
    type: String,
    required: true,
    enum: ['6', '7', '8', '9', '10']
  },
  materias: [{
    type: String,
    enum: ['Matemática', 'Português', 'Ciências Naturais', 'Física', 'Química', 'História', 'Geografia']
  }],
  manuais: {
    type: mongoose.Schema.Types.Mixed, // { [materia]: 'MINED' | 'Plural' }
    default: {}
  },
  plano: {
    type: String,
    required: true,
    enum: ['Basico', 'Standard', 'Premium'],
    default: 'Standard'
  },
  encarregado: {
    nome: String,
    whatsapp: String
  },
  estado: {
    type: String,
    enum: ['Activo', 'Suspenso', 'Em atraso', 'Cancelado'],
    default: 'Activo'
  },
  pagamento: {
    metodo: { type: String, enum: ['Multicaixa', 'Unitel Money', 'Transferência', 'Dinheiro'], default: 'Multicaixa' },
    ultimoPagamento: Date,
    proximoVencimento: Date,
    emAtraso: { type: Boolean, default: false }
  },
  progresso: {
    licoesConcluidas: { type: Number, default: 0 },
    quizzesFeitos: { type: Number, default: 0 },
    mediaQuizzes: { type: Number, default: 0 },
    pontos: { type: Number, default: 0 },
    diasConsecutivos: { type: Number, default: 0 },
    ultimoAcesso: Date
  },
  tutorIA: {
    perguntasMes: { type: Number, default: 0 },
    mesReferencia: { type: String, default: () => new Date().toISOString().slice(0, 7) } // "2025-07"
  },
  bot: {
    estado: { type: String, default: 'novo' }, // novo | menu | tutor | quiz
    contexto: { type: mongoose.Schema.Types.Mixed, default: {} },
    historicoMensagens: { type: Number, default: 0 }
  },
  ativo: { type: Boolean, default: true }
}, { timestamps: true });

// Índices (whatsapp já tem índice único via `unique: true` acima)
alunoSchema.index({ classe: 1, estado: 1 });
alunoSchema.index({ plano: 1 });

module.exports = mongoose.model('Aluno', alunoSchema);
