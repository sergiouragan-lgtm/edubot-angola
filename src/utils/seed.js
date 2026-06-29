require('dotenv').config();
const mongoose = require('mongoose');
const Admin = require('../models/Admin');
const Conteudo = require('../models/Conteudo');
const { Quiz } = require('../models/Quiz');

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB conectado');

    // ─── ADMIN ───
    const adminExiste = await Admin.findOne({ email: process.env.ADMIN_EMAIL });
    if (!adminExiste) {
      await Admin.create({
        nome: 'Admin EduBot',
        email: process.env.ADMIN_EMAIL || 'admin@edubotangola.ao',
        password: process.env.ADMIN_PASSWORD || 'Admin@2025!',
        role: 'superadmin'
      });
      console.log('✅ Admin criado:', process.env.ADMIN_EMAIL);
    } else {
      console.log('ℹ️  Admin já existe');
    }

    // ─── CONTEÚDOS ───
    await Conteudo.deleteMany({});
    await Conteudo.insertMany([
      // 6ª Classe
      { titulo: 'Números Inteiros — Adição e Subtracção', classe: '6', materia: 'Matemática', ordem: 1,
        conteudo: `Os números inteiros incluem negativos, zero e positivos.\n\nRegras importantes:\n• (+) + (+) = positivo\n• (-) + (-) = negativo\n• Sinais diferentes: subtrai e mantém o sinal do maior\n\nExemplo: (-5) + (+8) = +3 ✅\nExemplo: (+4) + (-9) = -5 ✅`,
        exercicio: 'Calcula: (-7) + (+12) + (-3) = ?' },
      { titulo: 'Tipos de Frases em Português', classe: '6', materia: 'Português', ordem: 1,
        conteudo: `As frases classificam-se quanto à atitude do falante:\n\n📌 Declarativa — afirma ou nega algo\nEx: "Luanda é a capital de Angola."\n\n📌 Interrogativa — faz uma pergunta\nEx: "Qual é a capital de Angola?"\n\n📌 Exclamativa — expressa emoção\nEx: "Que cidade bonita!"\n\n📌 Imperativa — dá uma ordem ou pedido\nEx: "Estuda todos os dias."`,
        exercicio: 'Classifica a frase: "Vai ao mercado comprar feijão!" — Que tipo de frase é?' },
      // 7ª Classe
      { titulo: 'Equações do 1º Grau', classe: '7', materia: 'Matemática', ordem: 1,
        conteudo: `Uma equação do 1º grau tem a forma: ax + b = c\n\nComo resolver:\n1️⃣ Isola o x num dos lados\n2️⃣ Efectua as operações inversas\n3️⃣ Verifica a solução\n\nExemplo: 2x + 3 = 11\n→ 2x = 11 - 3 = 8\n→ x = 8 ÷ 2\n→ x = 4 ✅\n\nVerificação: 2(4) + 3 = 11 ✓`,
        exercicio: 'Resolve: 3x - 5 = 16. Qual é o valor de x?' },
      { titulo: 'Célula — Estrutura e Função', classe: '7', materia: 'Ciências Naturais', ordem: 1,
        conteudo: `A célula é a unidade básica da vida. Existem dois tipos principais:\n\n🔬 Célula Animal:\n• Membrana celular\n• Citoplasma\n• Núcleo (com ADN)\n• Mitocôndrias (energia)\n\n🌿 Célula Vegetal (tem mais):\n• Parede celular (protecção)\n• Cloroplastos (fotossíntese)\n• Vacúolo central (armazenamento)\n\nCuriosidade: O corpo humano tem cerca de 37 biliões de células!`,
        exercicio: 'Qual estrutura celular é exclusiva das plantas e permite a fotossíntese?' },
      // 8ª Classe
      { titulo: 'Teorema de Pitágoras', classe: '8', materia: 'Matemática', ordem: 1,
        conteudo: `Em todo o triângulo rectângulo:\na² = b² + c²\n\nOnde:\n• a = hipotenusa (lado oposto ao ângulo recto — o maior)\n• b e c = catetos (os outros dois lados)\n\nExemplo clássico:\nb = 3 cm, c = 4 cm\na² = 9 + 16 = 25\na = √25 = 5 cm ✅\n\nAplicações práticas:\n• Calcular a diagonal de um terreno\n• Construção civil em Angola`,
        exercicio: 'Um triângulo tem catetos de 6 cm e 8 cm. Qual é a hipotenusa?' },
      { titulo: 'Velocidade Média — Movimento Uniforme', classe: '8', materia: 'Física', ordem: 1,
        conteudo: `A velocidade média mede o quão rápido um objecto se move.\n\nFórmula: v = d ÷ t\n• v = velocidade (m/s ou km/h)\n• d = distância percorrida\n• t = tempo gasto\n\nExemplo: Um táxi em Luanda percorre 60 km em 2 horas.\nv = 60 ÷ 2 = 30 km/h ✅\n\nConversão: 1 m/s = 3,6 km/h`,
        exercicio: 'Um autocarro vai do Kilamba ao Largo do Kinaxixi (25 km) em 40 minutos. Qual é a sua velocidade média em km/h?' },
      // 9ª Classe
      { titulo: 'Funções Quadráticas', classe: '9', materia: 'Matemática', ordem: 1,
        conteudo: `Uma função quadrática tem a forma: f(x) = ax² + bx + c\n\nO gráfico é uma parábola:\n• a > 0 → parábola abre para cima (⋃)\n• a < 0 → parábola abre para baixo (⋂)\n\nVértice (ponto máximo ou mínimo):\nx_v = -b ÷ (2a)\ny_v = f(x_v)\n\nExemplo: f(x) = x² - 4x + 3\n• a=1 (⋃), b=-4, c=3\n• x_v = 4 ÷ 2 = 2\n• y_v = 4 - 8 + 3 = -1\n• Vértice: (2, -1)`,
        exercicio: 'Para f(x) = x² - 6x + 5, encontra o vértice da parábola.' },
      { titulo: 'Ligações Químicas — Iónica e Covalente', classe: '9', materia: 'Química', ordem: 1,
        conteudo: `Os átomos ligam-se para ficarem mais estáveis.\n\n⚡ Ligação Iónica:\n• Entre metal e não-metal\n• Transferência de electrões\n• Ex: NaCl (sal de cozinha) — Na dá 1e⁻ ao Cl\n\n🔗 Ligação Covalente:\n• Entre não-metais\n• Partilha de electrões\n• Ex: H₂O (água), CO₂ (dióxido de carbono)\n\nDica: Sal = iónica | Açúcar = covalente`,
        exercicio: 'O KBr (brometo de potássio) é formado por que tipo de ligação? Justifica.' },
      // 10ª Classe
      { titulo: 'Trigonometria — Seno, Cosseno e Tangente', classe: '10', materia: 'Matemática', ordem: 1,
        conteudo: `Num triângulo rectângulo com ângulo α:\n\nsen(α) = cateto oposto ÷ hipotenusa\ncos(α) = cateto adjacente ÷ hipotenusa\ntg(α) = cateto oposto ÷ cateto adjacente\n\nMnemónica: SOH-CAH-TOA\n\nValores importantes:\nsen(30°) = 0,5 | cos(30°) = √3/2\nsen(45°) = √2/2 | cos(45°) = √2/2\nsen(60°) = √3/2 | cos(60°) = 0,5\n\nIdentidade fundamental: sen²(α) + cos²(α) = 1`,
        exercicio: 'Num triângulo rectângulo, a hipotenusa mede 10 cm e um ângulo é 30°. Qual é o cateto oposto?' },
      { titulo: 'Leis de Newton — Aplicações Avançadas', classe: '10', materia: 'Física', ordem: 1,
        conteudo: `1ª Lei (Inércia): Um corpo em repouso ou movimento uniforme mantém o seu estado, salvo força exterior.\n\n2ª Lei (F = ma): A força resultante é igual à massa × aceleração.\nF (Newton) = m (kg) × a (m/s²)\n\n3ª Lei (Acção e Reacção): A toda a acção corresponde uma reacção igual e contrária.\n\nExemplo angolano: Um camião de 5 toneladas (5000 kg) trava com aceleração de 3 m/s².\nF = 5000 × 3 = 15.000 N de força de travagem`,
        exercicio: 'Uma força de 200 N actua sobre um objecto de 40 kg. Qual é a aceleração?' }
    ]);
    console.log('✅ Conteúdos criados: 10 lições (6ª à 10ª classe)');

    // ─── QUIZZES ───
    await Quiz.deleteMany({});
    await Quiz.insertMany([
      {
        titulo: 'Números Inteiros — Quiz 1', classe: '6', materia: 'Matemática',
        perguntas: [
          { texto: 'Quanto é (-5) + (+8)?', opcoes: [{letra:'A',texto:'+3'},{letra:'B',texto:'-3'},{letra:'C',texto:'+13'},{letra:'D',texto:'-13'}], respostaCorreta: 'A', explicacao: '-5 + 8 = 3. Sinais diferentes: subtrai (8-5=3) e mantém o sinal do maior (+)' },
          { texto: 'Qual é o resultado de (+4) + (-9)?', opcoes: [{letra:'A',texto:'+5'},{letra:'B',texto:'-5'},{letra:'C',texto:'+13'},{letra:'D',texto:'-13'}], respostaCorreta: 'B', explicacao: '4 + (-9) = -5. 9-4=5, e o sinal do maior (-9) é negativo' },
          { texto: 'Quanto é (-3) × (-4)?', opcoes: [{letra:'A',texto:'-12'},{letra:'B',texto:'+7'},{letra:'C',texto:'+12'},{letra:'D',texto:'-7'}], respostaCorreta: 'C', explicacao: 'Negativo × Negativo = Positivo. (-3)×(-4) = +12' }
        ]
      },
      {
        titulo: 'Equações 1º Grau', classe: '7', materia: 'Matemática',
        perguntas: [
          { texto: 'Resolve: 2x + 4 = 10. Qual é x?', opcoes: [{letra:'A',texto:'x = 2'},{letra:'B',texto:'x = 3'},{letra:'C',texto:'x = 4'},{letra:'D',texto:'x = 7'}], respostaCorreta: 'B', explicacao: '2x = 10 - 4 = 6 → x = 6÷2 = 3' },
          { texto: 'Se 5x - 3 = 17, então x vale?', opcoes: [{letra:'A',texto:'x = 3'},{letra:'B',texto:'x = 4'},{letra:'C',texto:'x = 5'},{letra:'D',texto:'x = 2'}], respostaCorreta: 'B', explicacao: '5x = 17+3 = 20 → x = 20÷5 = 4' }
        ]
      },
      {
        titulo: 'Teorema de Pitágoras', classe: '8', materia: 'Matemática',
        perguntas: [
          { texto: 'Num triângulo rectângulo com catetos 3 e 4, a hipotenusa é?', opcoes: [{letra:'A',texto:'5'},{letra:'B',texto:'7'},{letra:'C',texto:'6'},{letra:'D',texto:'25'}], respostaCorreta: 'A', explicacao: 'a² = 3² + 4² = 9 + 16 = 25 → a = √25 = 5' },
          { texto: 'Os catetos medem 5 e 12. Qual é a hipotenusa?', opcoes: [{letra:'A',texto:'13'},{letra:'B',texto:'17'},{letra:'C',texto:'15'},{letra:'D',texto:'11'}], respostaCorreta: 'A', explicacao: 'a² = 25 + 144 = 169 → a = √169 = 13' }
        ]
      },
      {
        titulo: 'Velocidade Média', classe: '8', materia: 'Física',
        perguntas: [
          { texto: 'Um carro percorre 120 km em 2h. Qual é a velocidade média?', opcoes: [{letra:'A',texto:'60 km/h'},{letra:'B',texto:'240 km/h'},{letra:'C',texto:'80 km/h'},{letra:'D',texto:'30 km/h'}], respostaCorreta: 'A', explicacao: 'v = d÷t = 120÷2 = 60 km/h' }
        ]
      },
      {
        titulo: 'Trigonometria', classe: '10', materia: 'Matemática',
        perguntas: [
          { texto: 'Qual é o valor de sen(30°)?', opcoes: [{letra:'A',texto:'1'},{letra:'B',texto:'√3/2'},{letra:'C',texto:'0,5'},{letra:'D',texto:'√2/2'}], respostaCorreta: 'C', explicacao: 'sen(30°) = 0,5 (ou 1/2). Valor fundamental a memorizar.' },
          { texto: 'A identidade fundamental da trigonometria é?', opcoes: [{letra:'A',texto:'sen + cos = 1'},{letra:'B',texto:'sen² + cos² = 1'},{letra:'C',texto:'tg = sen × cos'},{letra:'D',texto:'sen² - cos² = 0'}], respostaCorreta: 'B', explicacao: 'sen²(α) + cos²(α) = 1 é a identidade fundamental' }
        ]
      }
    ]);
    console.log('✅ Quizzes criados: 5 quizzes (6ª à 10ª classe)');

    console.log('\n🎉 Seed concluído com sucesso!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`📧 Admin: ${process.env.ADMIN_EMAIL || 'admin@edubotangola.ao'}`);
    console.log(`🔐 Password: ${process.env.ADMIN_PASSWORD || 'Admin@2025!'}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    process.exit(0);
  } catch (err) {
    console.error('❌ Erro no seed:', err.message);
    process.exit(1);
  }
};

seed();
