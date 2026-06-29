const twilio = require('twilio');

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

const FROM = process.env.TWILIO_WHATSAPP_NUMBER; // whatsapp:+244923000000

/**
 * Envia mensagem WhatsApp simples
 */
const enviarMensagem = async (para, corpo) => {
  try {
    const msg = await client.messages.create({
      from: FROM,
      to: `whatsapp:${para}`,
      body: corpo
    });
    console.log(`📤 WhatsApp enviado para ${para} | SID: ${msg.sid}`);
    return msg;
  } catch (err) {
    console.error(`❌ Erro Twilio para ${para}:`, err.message);
    throw err;
  }
};

/**
 * Envia lista de opções numeradas
 */
const enviarMenu = async (para, titulo, opcoes) => {
  const corpo = `${titulo}\n\n` + opcoes.map((o, i) => `${i + 1}️⃣ ${o}`).join('\n');
  return enviarMensagem(para, corpo);
};

/**
 * Envia lição diária formatada
 */
const enviarLicao = async (para, licao) => {
  const corpo =
    `📚 *Lição do Dia — EduBot Angola*\n` +
    `📖 ${licao.materia} | ${licao.classe}ª Classe\n` +
    `━━━━━━━━━━━━━━━━\n\n` +
    `*${licao.titulo}*\n\n` +
    `${licao.conteudo}\n\n` +
    (licao.exercicio ? `✏️ *Exercício:* ${licao.exercicio}\n\n` : '') +
    `━━━━━━━━━━━━━━━━\n` +
    `💡 Responde *DUVIDA* para perguntar ao tutor IA\n` +
    `📊 Responde *PROGRESSO* para ver o teu desempenho`;
  return enviarMensagem(para, corpo);
};

/**
 * Envia quiz via WhatsApp
 */
const enviarQuiz = async (para, quiz, perguntaIndex = 0) => {
  const p = quiz.perguntas[perguntaIndex];
  const total = quiz.perguntas.length;
  const corpo =
    `✏️ *Quiz — ${quiz.materia} ${quiz.classe}ª Classe*\n` +
    `Pergunta ${perguntaIndex + 1}/${total}\n` +
    `━━━━━━━━━━━━━━━━\n\n` +
    `${p.texto}\n\n` +
    p.opcoes.map(o => `*${o.letra})* ${o.texto}`).join('\n') +
    `\n\nResponde com a letra: *A*, *B*, *C* ou *D*`;
  return enviarMensagem(para, corpo);
};

/**
 * Envia relatório semanal ao encarregado
 */
const enviarRelatorioEncarregado = async (paraEncarregado, aluno, stats) => {
  const corpo =
    `📊 *Relatório Semanal — EduBot Angola*\n\n` +
    `👤 Aluno: *${aluno.nome}*\n` +
    `📚 ${aluno.classe}ª Classe\n\n` +
    `*Desempenho da semana:*\n` +
    `✅ Lições concluídas: ${stats.licoes}\n` +
    `🏆 Quizzes feitos: ${stats.quizzes}\n` +
    `📈 Média de notas: ${stats.media}%\n` +
    `🔥 Dias de estudo: ${stats.dias}/7\n\n` +
    `${stats.media >= 70 ? '🌟 Excelente desempenho esta semana!' : stats.media >= 50 ? '💪 A melhorar! Continue a incentivar o estudo.' : '⚠️ Desempenho abaixo do esperado. Recomendamos mais estudo diário.'}\n\n` +
    `_EduBot Angola — Reforço Escolar via WhatsApp_`;
  return enviarMensagem(paraEncarregado, corpo);
};

/**
 * Envia lembrete de pagamento
 */
const enviarLembretePagamento = async (para, nomeAluno, valor, plano) => {
  const corpo =
    `💳 *Lembrete de Pagamento — EduBot Angola*\n\n` +
    `Olá! A mensalidade de *${nomeAluno}* está prestes a vencer.\n\n` +
    `📦 Plano: *${plano}*\n` +
    `💰 Valor: *${valor.toLocaleString()} Kz*\n\n` +
    `Para pagar, usa:\n` +
    `📱 *Multicaixa Express* — +244 923 000 000\n` +
    `📞 *Unitel Money* — +244 923 000 000\n\n` +
    `Após pagamento, envia o comprovativo para este número.\n\n` +
    `_Obrigado por confiar no EduBot Angola! 📚_`;
  return enviarMensagem(para, corpo);
};

/**
 * Envia alerta ao admin
 */
const alertarAdmin = async (mensagem) => {
  if (!process.env.ADMIN_WHATSAPP) return;
  const adminNum = process.env.ADMIN_WHATSAPP.replace('whatsapp:', '');
  return enviarMensagem(adminNum, `🤖 *EduBot Admin Alert*\n\n${mensagem}`);
};

module.exports = {
  enviarMensagem,
  enviarMenu,
  enviarLicao,
  enviarQuiz,
  enviarRelatorioEncarregado,
  enviarLembretePagamento,
  alertarAdmin
};
