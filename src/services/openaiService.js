const OpenAI = require('openai');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const SYSTEM_PROMPT = `És o EduBot Angola, um professor virtual especializado no currículo angolano da 6ª à 10ª classe.

REGRAS:
- Respondes SEMPRE em Português europeu, claro e acessível para adolescentes angolanos
- Usas exemplos práticos do dia-a-dia angolano (kwanzas, nomes locais, contexto de Luanda/Angola)
- És paciente, encorajador e nunca críticas negativamente
- Estruturas as explicações em passos simples e numerados quando possível
- Para Matemática, mostras SEMPRE os cálculos passo a passo
- Limitas as respostas a 300 palavras para ser legível no WhatsApp
- Usas emojis moderadamente para tornar o texto mais apelativo
- Se a pergunta não for sobre educação, redireccionas gentilmente para matérias escolares
- Terminas SEMPRE com uma pergunta de verificação de compreensão ou um encorajamento

MATÉRIAS QUE DOMINAS:
6ª-10ª Classe: Matemática, Português, Ciências Naturais, Física, Química, História de Angola, Geografia`;

/**
 * Resposta do tutor IA a uma dúvida do aluno
 */
const responderDuvida = async (pergunta, aluno, historico = []) => {
  try {
    const contextoAluno = `[Aluno: ${aluno.nome} | ${aluno.classe}ª Classe | Matérias: ${aluno.materias.join(', ')}]`;

    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: `${contextoAluno}\n\nPergunta: ${pergunta}` }
    ];

    // Adicionar histórico recente (máx 4 mensagens)
    if (historico.length > 0) {
      const historicoRecente = historico.slice(-4);
      messages.splice(1, 0, ...historicoRecente);
    }

    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o',
      messages,
      max_tokens: 500,
      temperature: 0.7
    });

    return completion.choices[0].message.content;
  } catch (err) {
    console.error('❌ Erro OpenAI:', err.message);
    return '⚠️ Ocorreu um erro ao processar a tua pergunta. Tenta novamente em alguns segundos.';
  }
};

/**
 * Gerar lição do dia automaticamente
 */
const gerarLicao = async (classe, materia, temaAnterior = null) => {
  try {
    const prompt = `Gera uma lição de ${materia} para a ${classe}ª Classe do ensino angolano.
${temaAnterior ? `O tema anterior foi: "${temaAnterior}". Avança para o próximo tema lógico.` : ''}

Formato OBRIGATÓRIO (texto simples para WhatsApp, sem markdown):
TITULO: [título conciso]
CONTEUDO: [explicação em 150-200 palavras, com exemplos angolanos]
EXERCICIO: [1 exercício prático simples]

Responde APENAS neste formato, sem texto adicional.`;

    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: prompt }
      ],
      max_tokens: 400,
      temperature: 0.8
    });

    const texto = completion.choices[0].message.content;
    const titulo = texto.match(/TITULO:\s*(.+)/)?.[1]?.trim() || `Lição de ${materia}`;
    const conteudo = texto.match(/CONTEUDO:\s*([\s\S]+?)(?=EXERCICIO:|$)/)?.[1]?.trim() || texto;
    const exercicio = texto.match(/EXERCICIO:\s*(.+)/)?.[1]?.trim() || '';

    return { titulo, conteudo, exercicio };
  } catch (err) {
    console.error('❌ Erro ao gerar lição:', err.message);
    return null;
  }
};

/**
 * Corrigir resposta de exercício
 */
const corrigirExercicio = async (exercicio, respostaAluno, aluno) => {
  try {
    const prompt = `Exercício: "${exercicio}"
Resposta do aluno (${aluno.nome}, ${aluno.classe}ª Classe): "${respostaAluno}"

Corrige a resposta em 3 linhas máximo:
1. Diz se está CORRECTO ou INCORRECTO
2. Apresenta a solução correcta passo a passo (se errada)
3. Encoraja o aluno`;

    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: prompt }
      ],
      max_tokens: 250,
      temperature: 0.5
    });

    return completion.choices[0].message.content;
  } catch (err) {
    console.error('❌ Erro ao corrigir exercício:', err.message);
    return '⚠️ Não foi possível corrigir neste momento. Tenta novamente.';
  }
};

module.exports = { responderDuvida, gerarLicao, corrigirExercicio };
