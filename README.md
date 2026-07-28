# 🤖 EduBot Angola — Backend Node.js

Plataforma de reforço escolar via WhatsApp para alunos da 6ª à 10ª Classe em Angola.

---

## 📦 Stack Tecnológica

| Camada | Tecnologia |
|--------|-----------|
| Servidor | Node.js + Express |
| Base de dados | MongoDB + Mongoose |
| WhatsApp | Meta WhatsApp Cloud API |
| Inteligência Artificial | Anthropic Claude |
| Autenticação | JWT (30 dias) |
| Agendador | node-schedule |
| Segurança | Helmet + Rate Limit + bcryptjs |

---

## 🚀 Instalação Rápida

### 1. Pré-requisitos
- Node.js v18+
- MongoDB local ou Atlas
- Conta Meta for Developers com uma App WhatsApp configurada
- Chave de API Anthropic

### 2. Instalar dependências
```bash
npm install
```

### 3. Configurar variáveis de ambiente
```bash
cp .env.example .env
# Abre .env e preenche as tuas credenciais
```

### 4. Popular base de dados (seed)
```bash
npm run seed
```
Cria: admin, 10 lições (6ª-10ª), 5 quizzes

### 5. Iniciar servidor
```bash
# Desenvolvimento (com auto-reload)
npm run dev

# Produção
npm start
```

Servidor disponível em: `http://localhost:3000`

---

## 🔑 Credenciais Iniciais (após seed)

```
Email: admin@edubotangola.ao
Password: Admin@2025!
```

---

## 📡 Endpoints da API

### Autenticação
```
POST   /api/auth/login          Login do admin
GET    /api/auth/me             Dados do admin autenticado
```

### Alunos
```
GET    /api/alunos              Listar (filtros: classe, plano, estado, q)
POST   /api/alunos              Criar aluno
GET    /api/alunos/:id          Obter aluno
PUT    /api/alunos/:id          Actualizar aluno
DELETE /api/alunos/:id          Cancelar aluno (soft delete)
POST   /api/alunos/:id/mensagem          Enviar WhatsApp manual
POST   /api/alunos/:id/lembrete-pagamento  Enviar lembrete de pagamento
```

### Conteúdos (Lições)
```
GET    /api/conteudos           Listar (filtros: classe, materia)
POST   /api/conteudos           Criar lição
PUT    /api/conteudos/:id       Actualizar
DELETE /api/conteudos/:id       Desactivar
POST   /api/conteudos/:id/enviar/:alunoId  Enviar a aluno específico
```

### Quizzes
```
GET    /api/quizzes             Listar quizzes
POST   /api/quizzes             Criar quiz
PUT    /api/quizzes/:id         Actualizar
GET    /api/quizzes/:id/tentativas  Ver tentativas dos alunos
```

### Pagamentos
```
GET    /api/pagamentos          Listar (filtros: estado, mes)
POST   /api/pagamentos          Registar pagamento
GET    /api/pagamentos/resumo   KPIs financeiros
```

### Dashboard
```
GET    /api/dashboard/stats     KPIs gerais + ranking
```

### Webhook (Meta WhatsApp Cloud API)
```
GET    /webhook/whatsapp        Verificação do webhook (usado pela Meta ao configurar)
POST   /webhook/whatsapp        Receber mensagens WhatsApp
```

---

## 💬 Fluxo do Bot WhatsApp

```
Novo Utilizador:
  WhatsApp → /webhook/whatsapp → processarMensagem()
    → iniciarRegisto() → [escolher classe] → [escolher plano]
    → [escolher matérias] → Aluno criado no MongoDB
    → Mensagem de boas-vindas enviada

Aluno Existente:
  LICAO     → enviarLicaoDia()    → lição do MongoDB
  QUIZ      → iniciarQuiz()       → quiz aleatório + correção automática
  DUVIDA    → iniciarTutor()      → Claude responde
  PROGRESSO → mostrarProgresso()  → estatísticas do aluno
  RANKING   → mostrarRanking()    → top 5 por pontos
  PAGAMENTO → mostrarPagamento()  → instruções de pagamento
```

---

## ⏰ Tarefas Automáticas (Agendador)

| Hora | Tarefa |
|------|--------|
| 07:00 todos os dias | Envia lição diária a todos os alunos activos |
| 09:00 todos os dias | Verifica e notifica pagamentos em atraso |
| 10:00 todos os dias | Suspende alunos em atraso há +7 dias |
| 20:00 às sextas | Relatório semanal aos encarregados (Premium) |
| 20:00 aos domingos | Publica ranking semanal |

---

## 💳 Planos

| Plano | Preço | Matérias | Tutor IA |
|-------|-------|----------|----------|
| Básico | 3.000 Kz/mês | 1 | ✗ |
| Standard | 6.000 Kz/mês | 3 | 50/mês |
| Premium | 12.000 Kz/mês | 7 | ∞ 24h |

---

## 🔧 Configuração WhatsApp Cloud API (Meta)

1. Acede a [developers.facebook.com](https://developers.facebook.com) e cria uma App do tipo "Business"
2. Adiciona o produto **WhatsApp** à App
3. Em **WhatsApp → API Setup**, copia o `Phone Number ID` (número de teste grátis para começar) e gera um `Access Token`
4. Em **WhatsApp → Configuration**, define o **Webhook**:
   - Callback URL: `https://teu-dominio.ao/webhook/whatsapp`
   - Verify Token: o mesmo valor que puseres em `WHATSAPP_VERIFY_TOKEN`
   - Subscreve o campo `messages`
5. Para produção (número próprio, não o de teste), regista o teu número angolano em **WhatsApp → API Setup → Add phone number** e segue a verificação do Business Manager

---

## 🏗️ Estrutura do Projecto

```
edubot-backend/
├── src/
│   ├── server.js              # Servidor principal
│   ├── config/
│   │   └── database.js        # Conexão MongoDB
│   ├── middleware/
│   │   └── auth.js            # Autenticação JWT
│   ├── models/
│   │   ├── Admin.js           # Model admin
│   │   ├── Aluno.js           # Model aluno
│   │   ├── Conteudo.js        # Model lições
│   │   ├── Quiz.js            # Model quizzes + tentativas
│   │   └── Pagamento.js       # Model pagamentos
│   ├── controllers/
│   │   └── botController.js   # Lógica WhatsApp (800+ linhas)
│   ├── services/
│   │   ├── whatsappService.js # Envio de mensagens WhatsApp (Meta Cloud API)
│   │   └── aiService.js       # Tutor IA + geração de lições (Claude)
│   ├── routes/
│   │   ├── auth.js            # Login admin
│   │   ├── alunos.js          # CRUD alunos
│   │   ├── conteudos.js       # CRUD lições
│   │   ├── quizzes.js         # CRUD quizzes
│   │   ├── pagamentos.js      # Gestão pagamentos
│   │   ├── dashboard.js       # KPIs
│   │   └── webhook.js         # Webhook Meta (verificação GET + mensagens POST)
│   ├── jobs/
│   │   └── scheduler.js       # Agendador automático
│   └── utils/
│       └── seed.js            # Dados iniciais
├── .env.example               # Template de configuração
├── package.json
└── README.md
```

---

## 🌍 Produção (Deploy)

### Opção 1 — VPS Ubuntu (recomendado para Angola)
```bash
# Instalar PM2
npm install -g pm2

# Iniciar com PM2
pm2 start src/server.js --name edubot-angola

# Auto-iniciar após reboot
pm2 startup
pm2 save
```

### Opção 2 — Render.com (gratuito)
1. Liga o repositório GitHub
2. Build Command: `npm install`
3. Start Command: `npm start`
4. Adiciona as variáveis de ambiente

---

## 📞 Suporte

- **WhatsApp**: +244 923 000 000
- **Email**: admin@edubotangola.ao
- **Desenvolvido por**: EduBot Angola © 2025
