const mongoose = require('mongoose');

const sessaoSchema = new mongoose.Schema({
  whatsapp: { type: String, required: true, unique: true },
  estado:   { type: String, default: 'inicio' },
  dados:    { type: mongoose.Schema.Types.Mixed, default: {} },
  updatedAt:{ type: Date, default: Date.now, expires: 3600 } // expira após 1 hora de inactividade
}, { timestamps: true });

sessaoSchema.index({ whatsapp: 1 });

module.exports = mongoose.model('Sessao', sessaoSchema);
