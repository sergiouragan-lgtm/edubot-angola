const mongoose = require('mongoose');

const perguntaSchema = new mongoose.Schema({
  texto: { type: String, required: true },
  opcoes: [{ letra: String, texto: String }],
  respostaCorreta: { type: String, required: true }, // letra: 'A', 'B', 'C', 'D'
  explicacao: String
});

const quizSchema = new mongoose.Schema({
  titulo: { type: String, required: true },
  classe: { type: String, required: true, enum: ['6', '7', '8', '9', '10'] },
  materia: {
    type: String,
    required: true,
    enum: ['Matemática', 'Português', 'Ciências Naturais', 'Física', 'Química', 'História', 'Geografia']
  },
  perguntas: [perguntaSchema],
  ativo: { type: Boolean, default: true },
  stats: {
    totalTentativas: { type: Number, default: 0 },
    mediaScore: { type: Number, default: 0 },
    totalAprovados: { type: Number, default: 0 }
  }
}, { timestamps: true });

// Model para registar tentativas de quiz
const tentativaSchema = new mongoose.Schema({
  aluno: { type: mongoose.Schema.Types.ObjectId, ref: 'Aluno', required: true },
  quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
  respostas: [{ pergunta: Number, resposta: String, correta: Boolean }],
  score: { type: Number, required: true },
  percentagem: { type: Number, required: true },
  completado: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = {
  Quiz: mongoose.model('Quiz', quizSchema),
  Tentativa: mongoose.model('Tentativa', tentativaSchema)
};
