const Anthropic = require('@anthropic-ai/sdk');

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5';

const SYSTEM_PROMPT = `És o EduBot Angola, um professor virtual especializado no currículo angolano da 6ª à 10ª classe.

REGRAS:
- Respondes SEMPRE em Português europeu, claro e acessível para adolescentes angolanos
- Usas exemplos práticos do dia-a-dia angolano (kwanzas, nomes locais, contexto de Luanda/Angola)
- És paciente, encorajador e nunca críticas negativamente
- Estruturas as explicações em passos simples e numerados quando possível
- Para Matemática, mostras SEMPRE os cálculos passo a passo, em texto simples (ex: "a² = b² + c²"), NUNCA em LaTeX (nada de $$ ou \frac)
- FORMATAÇÃO: texto simples de WhatsApp APENAS — usa *asterisco* para negrito e _underscore_ para itálico; NUNCA uses títulos markdown (#, ##), listas com "-" ou "*" no início da linha, nem blocos de código
- Limitas as respostas a 300 palavras para ser legível no WhatsApp
- Usas emojis moderadamente para tornar o texto mais apelativo
- Se a pergunta não for sobre educação, redireccionas gentilmente para matérias escolares
- Terminas SEMPRE com uma pergunta de verificação de compreensão ou um encorajamento

MATÉRIAS QUE DOMINAS:
6ª-10ª Classe: Matemática, Português, Ciências Naturais, Física, Química, História de Angola, Geografia`;

// Alguns modelos incluem blocos de "thinking" antes do texto — extrai sempre o primeiro bloco de texto
const extrairTexto = (resposta) => resposta.content.find(b => b.type === 'text')?.text || '';

/**
 * Resposta do tutor IA a uma dúvida do aluno
 */
const responderDuvida = async (pergunta, aluno, historico = [], materiaFoco = null) => {
  try {
    const contextoAluno = `[Aluno: ${aluno.nome} | ${aluno.classe}ª Classe | Matérias: ${aluno.materias.join(', ')}` +
      (materiaFoco ? ` | Matéria em foco agora: ${materiaFoco}` : '') + `]`;

    // Histórico recente (máx 4 mensagens) + a pergunta actual
    const messages = [
      ...historico.slice(-4),
      { role: 'user', content: `${contextoAluno}\n\nPergunta: ${pergunta}` }
    ];

    const resposta = await anthropic.messages.create({
      model: MODEL,
      system: SYSTEM_PROMPT,
      messages,
      max_tokens: 800
    });

    return extrairTexto(resposta);
  } catch (err) {
    console.error('❌ Erro Anthropic:', err.message);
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

    const resposta = await anthropic.messages.create({
      model: MODEL,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 700
    });

    const texto = extrairTexto(resposta);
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
const corrigirExercicio = async (exercicio, respostaAluno, aluno, materia) => {
  try {
    const prompt = `Matéria: ${materia || aluno.materias?.[0] || 'não especificada'}
Exercício: "${exercicio}"
Resposta do aluno (${aluno.nome}, ${aluno.classe}ª Classe): "${respostaAluno}"

Corrige a resposta em 3 linhas máximo:
1. Diz se está CORRECTO ou INCORRECTO
2. Apresenta a solução correcta passo a passo (se errada)
3. Encoraja o aluno`;

    const resposta = await anthropic.messages.create({
      model: MODEL,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 250
    });

    return extrairTexto(resposta);
  } catch (err) {
    console.error('❌ Erro ao corrigir exercício:', err.message);
    return '⚠️ Não foi possível corrigir neste momento. Tenta novamente.';
  }
};

module.exports = { responderDuvida, gerarLicao, corrigirExercicio };
