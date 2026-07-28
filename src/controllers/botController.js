const Aluno = require('../models/Aluno');
const { Quiz, Tentativa } = require('../models/Quiz');
const Conteudo = require('../models/Conteudo');
const Sessao = require('../models/Sessao');
const { enviarMensagem, enviarQuiz } = require('../services/whatsappService');
const { responderDuvida, corrigirExercicio } = require('../services/aiService');

// Sessões persistentes no MongoDB
const getSessao = async (wa) => {
  const s = await Sessao.findOne({ whatsapp: wa });
  return s ? { estado: s.estado, dados: s.dados } : { estado: 'inicio', dados: {} };
};
const setSessao = async (wa, s) => {
  await Sessao.findOneAndUpdate(
    { whatsapp: wa },
    { estado: s.estado, dados: s.dados, updatedAt: new Date() },
    { upsert: true, new: true }
  );
};
const limparSessao = async (wa) => {
  await Sessao.deleteOne({ whatsapp: wa });
};

const MATERIAS = ['Matemática','Português','Ciências Naturais','Física','Química','História','Geografia'];

// Quota mensal de perguntas ao Tutor IA por plano (Infinity = ilimitado)
const QUOTA_TUTOR = { Basico: 0, Standard: 50, Premium: Infinity };

// Verifica (e reinicia se mudou o mês) a quota de Tutor IA do aluno
const obterQuotaTutor = (aluno) => {
  const mesAtual = new Date().toISOString().slice(0, 7);
  if (!aluno.tutorIA || aluno.tutorIA.mesReferencia !== mesAtual) {
    aluno.tutorIA = { perguntasMes: 0, mesReferencia: mesAtual };
  }
  const limite = QUOTA_TUTOR[aluno.plano] ?? 0;
  return { usadas: aluno.tutorIA.perguntasMes, limite };
};

// ─── HANDLER PRINCIPAL ───
const processarMensagem = async (req, res) => {
  res.sendStatus(200);
  try {
    // Formato do webhook da Meta (WhatsApp Cloud API)
    const value    = req.body.entry?.[0]?.changes?.[0]?.value;
    const mensagem = value?.messages?.[0];
    if (!mensagem) return; // ex: confirmação de entrega/leitura — não é uma mensagem do utilizador

    const corpo   = mensagem.text?.body?.trim() || '';
    const de      = mensagem.from ? `+${mensagem.from}` : '';
    const nomeWA  = value.contacts?.[0]?.profile?.name || 'Aluno';
    if (!de || !corpo) return;
    console.log(`📩 [${de}] "${corpo}"`);

    if (['MENU','INICIO','OLA','OLÁ','START'].includes(corpo.toUpperCase())) await limparSessao(de);
    if (corpo.toUpperCase() === 'AJUDA') return await enviarAjuda(de);

    const sessao = await getSessao(de);
    let aluno = await Aluno.findOne({ whatsapp: de });

    // Novo utilizador
    if (!aluno && !['registo_classe','registo_plano','registo_materias','registo_manuais'].includes(sessao.estado)) {
      return await iniciarRegisto(de, nomeWA, sessao);
    }

    if (aluno) {
      aluno.progresso.ultimoAcesso = new Date();
      await aluno.save();
    }

    // Estados de registo
    if (sessao.estado === 'registo_classe')   return await processarClasse(de, corpo, sessao, nomeWA);
    if (sessao.estado === 'registo_plano')    return await processarPlano(de, corpo, sessao);
    if (sessao.estado === 'registo_materias') return await processarMaterias(de, corpo, sessao);
    if (sessao.estado === 'registo_manuais')  return await processarManualMateria(de, corpo, sessao);

    // Comandos principais
    const cmd = corpo.toUpperCase();
    if (cmd === 'LICAO'     || cmd === '1') return await enviarLicaoDia(de, aluno);
    if (cmd === 'QUIZ'      || cmd === '2') return await iniciarQuiz(de, aluno, sessao);
    if (cmd === 'DUVIDA'    || cmd === '3') return await iniciarTutor(de, aluno, sessao);
    if (cmd === 'PROGRESSO' || cmd === '4') return await mostrarProgresso(de, aluno);
    if (cmd === 'RANKING'   || cmd === '5') return await mostrarRanking(de, aluno);
    if (cmd === 'PAGAMENTO' || cmd === '6') return await mostrarPagamento(de, aluno);
    if (cmd === 'MANUAIS'   || cmd === '7') return await mostrarManuais(de, aluno);

    // Estados activos
    if (sessao.estado === 'quiz_ativo')          return await processarRespostaQuiz(de, corpo, aluno, sessao);
    if (sessao.estado === 'tutor_ativo')         return await processarTutor(de, corpo, aluno, sessao);
    if (sessao.estado === 'aguardar_exercicio')  return await processarRespostaExercicio(de, corpo, aluno, sessao);
    if (sessao.estado === 'trocar_manual')       return await processarTrocaManual(de, corpo, aluno, sessao);

    // Fallback — tutor IA
    return await processarTutor(de, corpo, aluno, sessao);
  } catch (err) {
    console.error('❌ Erro webhook:', err);
  }
};

// ─── AJUDA ───
const enviarAjuda = (de) => enviarMensagem(de,
  `ℹ️ *Comandos EduBot Angola:*\n\n` +
  `1️⃣ *LICAO* — Lição do dia\n` +
  `2️⃣ *QUIZ* — Fazer um quiz\n` +
  `3️⃣ *DUVIDA* — Perguntar ao tutor IA\n` +
  `4️⃣ *PROGRESSO* — Ver o teu progresso\n` +
  `5️⃣ *RANKING* — Ranking da semana\n` +
  `6️⃣ *PAGAMENTO* — Informações de pagamento\n` +
  `7️⃣ *MANUAIS* — Ver e alterar os teus manuais\n` +
  `🔙 *MENU* — Voltar ao menu principal`);

// ─── REGISTO ───
const iniciarRegisto = async (de, nome, sessao) => {
  await setSessao(de, { estado: 'registo_classe', dados: { nome } });
  return enviarMensagem(de,
    `👋 Olá *${nome}*! Bem-vindo ao *EduBot Angola* 📚\n\n` +
    `O teu tutor de reforço escolar disponível 24h!\n\n` +
    `Em que classe estás?\n\n` +
    `1️⃣ 6ª Classe\n2️⃣ 7ª Classe\n3️⃣ 8ª Classe\n` +
    `4️⃣ 9ª Classe\n5️⃣ 10ª Classe`);
};

const processarClasse = async (de, corpo, sessao, nome) => {
  const map = {'1':'6','2':'7','3':'8','4':'9','5':'10','6':'6','7':'7','8':'8','9':'9','10':'10'};
  const classe = map[corpo.trim()];
  if (!classe) return enviarMensagem(de, `⚠️ Responde com um número de 1 a 5.`);
  sessao.dados.classe = classe;
  sessao.estado = 'registo_plano';
  await setSessao(de, sessao);
  return enviarMensagem(de,
    `✅ ${classe}ª Classe!\n\nEscolhe o teu plano:\n\n` +
    `1️⃣ *Básico* — 3.000 Kz/mês\n   • 1 matéria + lição diária\n\n` +
    `2️⃣ *Standard* — 6.000 Kz/mês\n   • 3 matérias + quizzes diários\n\n` +
    `3️⃣ *Premium* — 12.000 Kz/mês\n   • Tudo + tutor IA ilimitado 24h`);
};

const processarPlano = async (de, corpo, sessao) => {
  const map = {'1':'Basico','2':'Standard','3':'Premium'};
  const plano = map[corpo.trim()];
  if (!plano) return enviarMensagem(de, `⚠️ Escolhe 1, 2 ou 3.`);
  sessao.dados.plano = plano;
  sessao.estado = 'registo_materias';
  await setSessao(de, sessao);
  const max = {Basico:1, Standard:3, Premium:7};
  return enviarMensagem(de,
    `✅ Plano *${plano}*!\n\n` +
    `Escolhe até *${max[plano]}* matéria(s):\n\n` +
    `1️⃣ Matemática\n2️⃣ Português\n3️⃣ Ciências Naturais\n` +
    `4️⃣ Física\n5️⃣ Química\n6️⃣ História\n7️⃣ Geografia\n\n` +
    `Responde com os números separados por vírgula.\nEx: *1,2* para Matemática e Português`);
};

const processarMaterias = async (de, corpo, sessao) => {
  const max = {Basico:1, Standard:3, Premium:7};
  const nums = corpo.split(',').map(n => parseInt(n.trim())).filter(n => n >= 1 && n <= 7);
  const maxM = max[sessao.dados.plano];
  if (!nums.length)    return enviarMensagem(de, `⚠️ Responde com os números. Ex: *1,2*`);
  if (nums.length > maxM) return enviarMensagem(de, `⚠️ O teu plano permite no máximo *${maxM}* matéria(s).`);

  sessao.dados.materias = nums.map(n => MATERIAS[n-1]);
  sessao.dados.materiaAtual = 0;
  sessao.dados.manuais = {};
  sessao.estado = 'registo_manuais';
  await setSessao(de, sessao);

  // Começar a perguntar o manual de cada matéria
  return perguntarManual(de, sessao);
};

const perguntarManual = async (de, sessao) => {
  const { materias, materiaAtual } = sessao.dados;
  const materia = materias[materiaAtual];
  return enviarMensagem(de,
    `📚 *${materia}*\n\n` +
    `Que manual usas na tua escola para esta matéria?\n\n` +
    `1️⃣ Manual do *Ministério da Educação* (MINED)\n` +
    `2️⃣ Manual da *Plural Editora*\n` +
    `3️⃣ Não sei (usamos o MINED por defeito)\n\n` +
    `💡 Podes ver na capa do teu livro!`);
};

const processarManualMateria = async (de, corpo, sessao) => {
  const map = {'1':'MINED','2':'Plural','3':'MINED'};
  const manual = map[corpo.trim()];
  if (!manual) return enviarMensagem(de, `⚠️ Responde com 1, 2 ou 3.`);

  const { materias, materiaAtual } = sessao.dados;
  sessao.dados.manuais[materias[materiaAtual]] = manual;
  sessao.dados.materiaAtual++;
  await setSessao(de, sessao);

  // Ainda há matérias para perguntar
  if (sessao.dados.materiaAtual < materias.length) {
    return perguntarManual(de, sessao);
  }

  // Todas as matérias configuradas — criar aluno
  const { nome, classe, plano, materias: mat, manuais } = sessao.dados;

  const aluno = await Aluno.create({
    nome, whatsapp: de, classe, plano,
    materias: mat,
    manuais,
    pagamento: {
      proximoVencimento: new Date(Date.now() + 30*24*60*60*1000)
    }
  });

  await limparSessao(de);

  // Resumo dos manuais escolhidos
  const resumoManuais = mat.map(m => `📖 ${m}: *${manuais[m]}*`).join('\n');
  const valores = {Basico:'3.000', Standard:'6.000', Premium:'12.000'};

  return enviarMensagem(de,
    `🎉 *Inscrição concluída!*\n\n` +
    `👤 ${aluno.nome}\n` +
    `📚 ${aluno.classe}ª Classe · Plano ${aluno.plano}\n\n` +
    `*Os teus manuais:*\n${resumoManuais}\n\n` +
    `💳 Para activar, paga *${valores[aluno.plano]} Kz* via:\n` +
    `📱 Multicaixa: *+244 923 000 000*\n` +
    `📞 Unitel Money: *+244 923 000 000*\n\n` +
    `Após pagamento envia o comprovativo.\n` +
    `Bem-vindo ao EduBot Angola! 📚🇦🇴`);
};

// ─── VER E ALTERAR MANUAIS ───
const mostrarManuais = async (de, aluno) => {
  const linhas = aluno.materias.map(m =>
    `📖 ${m}: *${aluno.manuais?.[m] || 'MINED'}*`
  ).join('\n');

  await setSessao(de, { estado: 'trocar_manual', dados: {} });

  return enviarMensagem(de,
    `📚 *Os teus manuais actuais:*\n\n${linhas}\n\n` +
    `Queres alterar algum manual?\n\n` +
    aluno.materias.map((m,i) => `${i+1}️⃣ ${m}`).join('\n') +
    `\n\nResponde com o número da matéria para alterar, ou *MENU* para sair.`);
};

const processarTrocaManual = async (de, corpo, aluno, sessao) => {
  if (corpo.toUpperCase() === 'MENU') return mostrarMenu(de, aluno);
  const idx = parseInt(corpo.trim()) - 1;
  if (isNaN(idx) || idx < 0 || idx >= aluno.materias.length) {
    return enviarMensagem(de, `⚠️ Responde com o número da matéria ou *MENU*.`);
  }
  const materia = aluno.materias[idx];
  sessao.dados.materiaAlterar = materia;
  await setSessao(de, { estado: 'confirmar_manual', dados: sessao.dados });

  return enviarMensagem(de,
    `📚 *${materia}*\n\nEscolhe o novo manual:\n\n` +
    `1️⃣ Manual do *Ministério da Educação* (MINED)\n` +
    `2️⃣ Manual da *Plural Editora*\n\n` +
    `Manual actual: *${aluno.manuais?.[materia] || 'MINED'}*`);
};

// ─── MENU PRINCIPAL ───
const mostrarMenu = async (de, aluno) => {
  await limparSessao(de);
  return enviarMensagem(de,
    `📚 *EduBot Angola — Menu Principal*\n\n` +
    `Olá, *${aluno.nome.split(' ')[0]}*! 👋\n` +
    `${aluno.classe}ª Classe · Plano ${aluno.plano}\n\n` +
    `1️⃣ *LICAO* — Lição do dia\n` +
    `2️⃣ *QUIZ* — Fazer quiz\n` +
    `3️⃣ *DUVIDA* — Perguntar ao tutor IA\n` +
    `4️⃣ *PROGRESSO* — Ver o meu progresso\n` +
    `5️⃣ *RANKING* — Ranking da semana\n` +
    `6️⃣ *PAGAMENTO* — Informações de pagamento\n` +
    `7️⃣ *MANUAIS* — Ver e alterar os meus manuais\n\n` +
    `❓ *AJUDA* — Lista de comandos`);
};

// ─── LIÇÃO DO DIA (adaptada ao manual do aluno) ───
const enviarLicaoDia = async (de, aluno) => {
  const materia = aluno.materias[0];
  const manualAluno = aluno.manuais?.[materia] || 'MINED';

  // Procurar lição do manual correcto
  let licao = await Conteudo.findOne({
    classe: aluno.classe, materia, ativo: true,
    manual: { $in: [manualAluno, 'Ambos'] }
  }).sort({ createdAt: -1 });

  // Fallback: qualquer lição da matéria
  if (!licao) {
    licao = await Conteudo.findOne({ classe: aluno.classe, materia, ativo: true })
      .sort({ createdAt: -1 });
  }

  if (!licao) {
    return enviarMensagem(de,
      `📚 *Lição do Dia — ${materia}*\n` +
      `📖 Manual: ${manualAluno}\n\n` +
      `A lição de hoje está a ser preparada! ✍️\n\n` +
      `Enquanto isso, podes escrever *DUVIDA* e perguntar qualquer coisa sobre ${materia}!`);
  }

  await enviarMensagem(de,
    `📚 *Lição do Dia — EduBot Angola*\n` +
    `📖 ${materia} | ${aluno.classe}ª Classe | Manual: *${manualAluno}*\n` +
    `━━━━━━━━━━━━━━━━\n\n` +
    `*${licao.titulo}*\n\n${licao.conteudo}\n\n` +
    (licao.exercicio ? `✏️ *Exercício:* ${licao.exercicio}\n\nEnvia a tua resposta!` : '') +
    (licao.pagina ? `\n\n📄 Pág. ${licao.pagina} do teu manual` : ''));

  if (licao.exercicio) {
    await setSessao(de, { estado: 'aguardar_exercicio', dados: { exercicio: licao.exercicio, materia } });
  }

  aluno.progresso.licoesConcluidas += 1;
  await aluno.save();
};

// ─── QUIZ ───
const iniciarQuiz = async (de, aluno, sessao) => {
  const manualAluno = aluno.manuais?.[aluno.materias[0]] || 'MINED';
  const quiz = await Quiz.aggregate([
    { $match: { classe: aluno.classe, ativo: true } },
    { $sample: { size: 1 } }
  ]);
  if (!quiz.length) return enviarMensagem(de, `⚠️ Não há quizzes disponíveis para a ${aluno.classe}ª Classe ainda.`);
  const q = quiz[0];
  await setSessao(de, { estado: 'quiz_ativo', dados: { quizId: q._id.toString(), perguntaAtual: 0, respostas: [], pontos: 0 } });
  return enviarQuiz(de, q, 0);
};

const processarRespostaQuiz = async (de, corpo, aluno, sessao) => {
  const letra = corpo.trim().toUpperCase();
  if (!['A','B','C','D'].includes(letra)) return enviarMensagem(de, `⚠️ Responde com *A*, *B*, *C* ou *D*.`);
  const quiz = await Quiz.findById(sessao.dados.quizId);
  if (!quiz) return mostrarMenu(de, aluno);
  const p = quiz.perguntas[sessao.dados.perguntaAtual];
  const correta = letra === p.respostaCorreta.toUpperCase();
  if (correta) sessao.dados.pontos++;
  sessao.dados.respostas.push({ pergunta: sessao.dados.perguntaAtual, resposta: letra, correta });
  await enviarMensagem(de, correta
    ? `✅ *Correcto!* +10 pontos 🎉\n${p.explicacao ? `\n💡 ${p.explicacao}` : ''}`
    : `❌ *Incorrecto.* A resposta certa era *${p.respostaCorreta}*.\n${p.explicacao ? `\n💡 ${p.explicacao}` : ''}`);
  const proxima = sessao.dados.perguntaAtual + 1;
  if (proxima < quiz.perguntas.length) {
    sessao.dados.perguntaAtual = proxima;
    await setSessao(de, sessao);
    await new Promise(r => setTimeout(r, 1000));
    return enviarQuiz(de, quiz, proxima);
  }
  const total = quiz.perguntas.length;
  const pontos = sessao.dados.pontos;
  const pct = Math.round((pontos/total)*100);
  await Tentativa.create({ aluno: aluno._id, quiz: quiz._id, respostas: sessao.dados.respostas, score: pontos, percentagem: pct, completado: true });
  aluno.progresso.quizzesFeitos += 1;
  aluno.progresso.pontos += pontos * 10;
  aluno.progresso.mediaQuizzes = Math.round(((aluno.progresso.mediaQuizzes*(aluno.progresso.quizzesFeitos-1))+pct)/aluno.progresso.quizzesFeitos);
  await aluno.save();
  await limparSessao(de);
  return enviarMensagem(de,
    `🏁 *Quiz Terminado!*\n\n📊 Score: *${pontos}/${total}* (${pct}%)\n🏆 Pontos: +${pontos*10}\n\n` +
    `${pct>=80?'🌟 Excelente!':pct>=60?'💪 Bom resultado!':'📚 Estuda mais e tenta novamente!'}\n\nEscreve *MENU* para voltar.`);
};

// ─── TUTOR IA ───
const iniciarTutor = async (de, aluno, sessao) => {
  const { usadas, limite } = obterQuotaTutor(aluno);
  await aluno.save();

  if (usadas >= limite) {
    return enviarMensagem(de,
      `⚠️ *Tutor IA indisponível*\n\n` +
      (limite === 0
        ? `O teu plano *${aluno.plano}* não inclui o Tutor IA.\nFaz upgrade para *Standard* ou *Premium* para teres acesso.`
        : `Já usaste as tuas *${limite}* perguntas deste mês no plano *${aluno.plano}*.\nFaz upgrade para *Premium* para teres acesso ilimitado.`) +
      `\n\nEscreve *MENU* para voltar.`);
  }

  await setSessao(de, { estado: 'tutor_ativo', dados: { historico: [], materiaAtual: aluno.materias[0] } });
  const manualAluno = aluno.manuais?.[aluno.materias[0]] || 'MINED';
  return enviarMensagem(de,
    `🤖 *Tutor IA Activo — EduBot Angola*\n\n` +
    `Olá ${aluno.nome.split(' ')[0]}! Estou aqui para ajudar.\n` +
    `📖 A usar o manual: *${manualAluno}*\n\n` +
    `Faz a tua pergunta sobre qualquer matéria!\n\n` +
    `Exemplos:\n` +
    `• "Explica equações do 2º grau"\n` +
    `• "O que é a fotossíntese?"\n` +
    `• "Como calcular velocidade média?"\n\n` +
    `Escreve *MENU* para sair.`);
};

const processarTutor = async (de, corpo, aluno, sessao) => {
  if (corpo.toUpperCase() === 'MENU') return mostrarMenu(de, aluno);

  const { usadas, limite } = obterQuotaTutor(aluno);
  if (usadas >= limite) {
    await aluno.save();
    await limparSessao(de);
    return enviarMensagem(de,
      `⚠️ Atingiste o limite de *${limite}* perguntas do plano *${aluno.plano}* este mês.\n` +
      `Faz upgrade para *Premium* para teres acesso ilimitado.\n\nEscreve *MENU* para voltar.`);
  }

  await enviarMensagem(de, `🤔 A pensar...`);
  const materiaAtual = sessao.dados?.materiaAtual || aluno.materias?.[0] || 'Matemática';
  const resposta = await responderDuvida(corpo, aluno, sessao.dados?.historico || [], materiaAtual);
  if (!sessao.dados) sessao.dados = { historico: [], materiaAtual };
  sessao.dados.historico.push({ role:'user', content: corpo }, { role:'assistant', content: resposta });
  if (sessao.dados.historico.length > 8) sessao.dados.historico = sessao.dados.historico.slice(-8);
  sessao.estado = 'tutor_ativo';
  await setSessao(de, sessao);

  aluno.tutorIA.perguntasMes += 1;
  await aluno.save();

  return enviarMensagem(de, `🤖 *Tutor EduBot:*\n\n${resposta}\n\n_Escreve MENU para sair_`);
};

const processarRespostaExercicio = async (de, corpo, aluno, sessao) => {
  await enviarMensagem(de, `📝 A corrigir...`);
  const materia = sessao.dados?.materia || aluno.materias[0];
  const correcao = await corrigirExercicio(sessao.dados.exercicio, corpo, aluno, materia);
  await limparSessao(de);
  return enviarMensagem(de, `📋 *Correcção:*\n\n${correcao}\n\nEscreve *QUIZ* ou *MENU*.`);
};

// ─── PROGRESSO ───
const mostrarProgresso = async (de, aluno) => {
  const { progresso, manuais, materias } = aluno;
  const resumoManuais = materias.map(m => `📖 ${m}: ${manuais?.[m]||'MINED'}`).join('\n');
  return enviarMensagem(de,
    `📊 *O teu Progresso — EduBot Angola*\n\n` +
    `👤 ${aluno.nome} | ${aluno.classe}ª Classe\n` +
    `━━━━━━━━━━━━━━━━\n` +
    `✅ Lições concluídas: *${progresso.licoesConcluidas}*\n` +
    `🏆 Quizzes feitos: *${progresso.quizzesFeitos}*\n` +
    `📈 Média: *${progresso.mediaQuizzes}%*\n` +
    `⭐ Pontos: *${progresso.pontos}*\n` +
    `━━━━━━━━━━━━━━━━\n` +
    `*Os teus manuais:*\n${resumoManuais}\n` +
    `━━━━━━━━━━━━━━━━\n` +
    `${progresso.mediaQuizzes>=70?'🌟 Excelente!':'💪 Continua a estudar!'}`);
};

// ─── RANKING ───
const mostrarRanking = async (de, aluno) => {
  const top5 = await Aluno.find({ estado:'Activo' }).sort({'progresso.pontos':-1}).limit(5).select('nome progresso.pontos classe');
  const posicao = await Aluno.countDocuments({ estado:'Activo','progresso.pontos':{$gt:aluno.progresso.pontos} }) + 1;
  const medalhas = ['🥇','🥈','🥉','4️⃣','5️⃣'];
  const linhas = top5.map((a,i) => `${medalhas[i]} ${a.nome.split(' ')[0]} (${a.classe}ª) — ${a.progresso.pontos} pts`);
  return enviarMensagem(de,
    `🏆 *Ranking Semanal*\n━━━━━━━━━━━━━━━━\n` +
    linhas.join('\n') +
    `\n━━━━━━━━━━━━━━━━\n📍 A tua posição: *${posicao}º*\n⭐ Pontos: *${aluno.progresso.pontos}*\n\nFaz mais quizzes para subir! 🚀`);
};

// ─── PAGAMENTO ───
const mostrarPagamento = async (de, aluno) => {
  const valores = {Basico:'3.000', Standard:'6.000', Premium:'12.000'};
  const venc = aluno.pagamento.proximoVencimento ? new Date(aluno.pagamento.proximoVencimento).toLocaleDateString('pt-PT') : 'Não definido';
  return enviarMensagem(de,
    `💳 *Informações de Pagamento*\n\n` +
    `📦 Plano: *${aluno.plano}*\n` +
    `💰 Mensalidade: *${valores[aluno.plano]} Kz*\n` +
    `📅 Próximo vencimento: *${venc}*\n\n` +
    `*Formas de pagamento:*\n` +
    `📱 Multicaixa Express: *+244 923 000 000*\n` +
    `📞 Unitel Money: *+244 923 000 000*\n\n` +
    `Após pagamento, envia o comprovativo.\n_EduBot Angola 📚_`);
};

module.exports = { processarMensagem };
