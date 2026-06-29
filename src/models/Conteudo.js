const mongoose = require('mongoose');

const conteudoSchema = new mongoose.Schema({
  titulo: { type: String, required: true, trim: true },
  classe: { type: String, required: true, enum: ['6', '7', '8', '9', '10'] },
  materia: {
    type: String,
    required: true,
    enum: ['Matemática', 'Português', 'Ciências Naturais', 'Física', 'Química', 'História', 'Geografia']
  },
  conteudo: { type: String, required: true }, // texto da lição enviada via WhatsApp
  exercicio: { type: String },                // exercício prático
  duracao: { type: Number, default: 5 },      // minutos estimados
  ordem: { type: Number, default: 0 },        // ordem dentro da matéria
  ativo: { type: Boolean, default: true },
  stats: {
    totalEnviados: { type: Number, default: 0 },
    totalConcluidos: { type: Number, default: 0 }
  }
}, { timestamps: true });

conteudoSchema.index({ classe: 1, materia: 1 });

module.exports = mongoose.model('Conteudo', conteudoSchema);
