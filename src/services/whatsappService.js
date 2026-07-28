// Envio de mensagens via WhatsApp Cloud API (Meta)
const GRAPH_API_VERSION = 'v21.0';
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
const API_URL = `https://graph.facebook.com/${GRAPH_API_VERSION}/${PHONE_NUMBER_ID}/messages`;

/**
 * Envia mensagem WhatsApp simples
 */
const enviarMensagem = async (para, corpo) => {
  try {
    const to = para.replace(/^\+/, ''); // a Cloud API espera o número sem "+"
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${ACCESS_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to,
        type: 'text',
        text: { body: corpo }
      })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || `HTTP ${res.status}`);

    console.log(`📤 WhatsApp enviado para ${para} | ID: ${data.messages?.[0]?.id}`);
    return data;
  } catch (err) {
    console.error(`❌ Erro WhatsApp (Meta) para ${para}:`, err.message);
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
  return enviarMensagem(process.env.ADMIN_WHATSAPP, `🤖 *EduBot Admin Alert*\n\n${mensagem}`);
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
