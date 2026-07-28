const mongoose = require('mongoose');

const pagamentoSchema = new mongoose.Schema({
  aluno: { type: mongoose.Schema.Types.ObjectId, ref: 'Aluno', required: true },
  valor: { type: Number, required: true },
  plano: { type: String, required: true, enum: ['Basico', 'Standard', 'Premium'] },
  metodo: {
    type: String,
    required: true,
    enum: ['Multicaixa', 'Unitel Money', 'Transferência', 'Dinheiro']
  },
  referencia: { type: String, trim: true },
  mesReferencia: { type: String, required: true }, // Ex: "2025-07"
  estado: {
    type: String,
    enum: ['Pendente', 'Confirmado', 'Rejeitado'],
    default: 'Confirmado'
  },
  confirmaadoPor: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  notas: String
}, { timestamps: true });

pagamentoSchema.index({ aluno: 1, mesReferencia: 1 });
pagamentoSchema.index({ estado: 1, createdAt: -1 });

module.exports = mongoose.model('Pagamento', pagamentoSchema);
