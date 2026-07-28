const schedule = require('node-schedule');
const Aluno = require('../models/Aluno');
const Conteudo = require('../models/Conteudo');
const { enviarLicao, enviarLembretePagamento, enviarRelatorioEncarregado, alertarAdmin } = require('../services/whatsappService');

const startScheduler = () => {
  console.log('⏰ Agendador de lições iniciado');

  // ─── LIÇÃO DIÁRIA — todos os dias às 07:00 ───
  schedule.scheduleJob('0 7 * * *', async () => {
    console.log('📚 A enviar lições diárias...');
    try {
      const alunos = await Aluno.find({ estado: 'Activo', ativo: true });
      let enviados = 0;

      for (const aluno of alunos) {
        try {
          const materia = aluno.materias[new Date().getDate() % aluno.materias.length];
          const licao = await Conteudo.findOne({ classe: aluno.classe, materia, ativo: true })
            .sort({ createdAt: -1 });

          if (licao) {
            await enviarLicao(aluno.whatsapp, { ...licao.toObject(), classe: aluno.classe });
            enviados++;
            // Pausa de 200ms entre mensagens para evitar rate limit
            await new Promise(r => setTimeout(r, 200));
          }
        } catch (e) {
          console.error(`Erro ao enviar lição a ${aluno.whatsapp}:`, e.message);
        }
      }

      console.log(`✅ Lições enviadas: ${enviados}/${alunos.length}`);
      await alertarAdmin(`📚 Lições diárias enviadas: ${enviados}/${alunos.length} alunos`);
    } catch (err) {
      console.error('❌ Erro no agendador de lições:', err.message);
    }
  });

  // ─── LEMBRETES DE PAGAMENTO — todos os dias às 09:00 ───
  schedule.scheduleJob('0 9 * * *', async () => {
    console.log('💳 A verificar pagamentos em atraso...');
    try {
      const hoje = new Date();
      const limite = new Date(hoje.getTime() - 2 * 24 * 60 * 60 * 1000); // 2 dias atrás

      const emAtraso = await Aluno.find({
        estado: 'Activo',
        'pagamento.proximoVencimento': { $lt: hoje },
        'pagamento.emAtraso': false
      });

      const valores = { Basico: 3000, Standard: 6000, Premium: 12000 };

      for (const aluno of emAtraso) {
        try {
          await enviarLembretePagamento(aluno.whatsapp, aluno.nome, valores[aluno.plano], aluno.plano);
          await Aluno.findByIdAndUpdate(aluno._id, { 'pagamento.emAtraso': true });
          await new Promise(r => setTimeout(r, 300));
        } catch (e) {
          console.error(`Erro ao enviar lembrete a ${aluno.whatsapp}:`, e.message);
        }
      }

      if (emAtraso.length > 0) {
        console.log(`⚠️ Lembretes enviados: ${emAtraso.length} alunos`);
        await alertarAdmin(`⚠️ Pagamentos em atraso: ${emAtraso.length} alunos notificados`);
      }
    } catch (err) {
      console.error('❌ Erro no agendador de pagamentos:', err.message);
    }
  });

  // ─── RELATÓRIO SEMANAL AOS PAIS — sextas às 20:00 ───
  schedule.scheduleJob('0 20 * * 5', async () => {
    console.log('📊 A enviar relatórios semanais...');
    try {
      const alunos = await Aluno.find({
        estado: 'Activo',
        plano: 'Premium',
        'encarregado.whatsapp': { $exists: true, $ne: '' }
      });

      for (const aluno of alunos) {
        try {
          const stats = {
            licoes: aluno.progresso.licoesConcluidas,
            quizzes: aluno.progresso.quizzesFeitos,
            media: aluno.progresso.mediaQuizzes,
            dias: aluno.progresso.diasConsecutivos
          };
          await enviarRelatorioEncarregado(aluno.encarregado.whatsapp, aluno, stats);
          await new Promise(r => setTimeout(r, 300));
        } catch (e) {
          console.error(`Erro ao enviar relatório do aluno ${aluno.nome}:`, e.message);
        }
      }

      console.log(`✅ Relatórios enviados: ${alunos.length} encarregados`);
    } catch (err) {
      console.error('❌ Erro no agendador de relatórios:', err.message);
    }
  });

  // ─── RANKING SEMANAL — domingos às 20:00 ───
  schedule.scheduleJob('0 20 * * 0', async () => {
    console.log('🏆 A publicar ranking semanal...');
    try {
      const top3 = await Aluno.find({ estado: 'Activo' })
        .sort({ 'progresso.pontos': -1 })
        .limit(3)
        .select('nome classe progresso.pontos whatsapp');

      const medalhas = ['🥇', '🥈', '🥉'];
      const linhas = top3.map((a, i) => `${medalhas[i]} ${a.nome.split(' ')[0]} — ${a.progresso.pontos} pts`);

      // Notificar o top 3
      for (let i = 0; i < top3.length; i++) {
        try {
          await enviarMensagem(top3[i].whatsapp,
            `🏆 *Ranking Semanal — EduBot Angola*\n\n` +
            linhas.join('\n') +
            `\n\n${medalhas[i]} Parabéns! Estás no top 3 esta semana! 🎉`);
          await new Promise(r => setTimeout(r, 300));
        } catch (e) { /* ignorar */ }
      }

      // Reset de pontos semanais (opcional)
      // await Aluno.updateMany({}, { 'progresso.pontos': 0 });

      console.log('✅ Ranking publicado');
    } catch (err) {
      console.error('❌ Erro no ranking:', err.message);
    }
  });

  // ─── SUSPENDER ALUNOS EM ATRASO HÁ MAIS DE 7 DIAS ───
  schedule.scheduleJob('0 10 * * *', async () => {
    try {
      const limite = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const result = await Aluno.updateMany(
        { 'pagamento.emAtraso': true, 'pagamento.proximoVencimento': { $lt: limite } },
        { estado: 'Suspenso' }
      );
      if (result.modifiedCount > 0) {
        console.log(`🚫 Alunos suspensos: ${result.modifiedCount}`);
        await alertarAdmin(`🚫 ${result.modifiedCount} alunos suspensos por atraso de +7 dias`);
      }
    } catch (err) {
      console.error('❌ Erro ao suspender alunos:', err.message);
    }
  });
};

// importar enviarMensagem para o ranking
const { enviarMensagem } = require('../services/whatsappService');

module.exports = { startScheduler };
