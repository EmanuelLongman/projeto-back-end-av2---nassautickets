# nassauTickets

Sistema Web de Controle de Atendimento para um **Laboratório de Análises Clínicas**, desenvolvido como projeto acadêmico da UNINASSAU.

## Objetivo

Organizar a emissão, a fila, a chamada e o atendimento de senhas. O cliente utiliza o totem sem informar dados pessoais; o painel exibe as cinco últimas chamadas e anuncia a senha por áudio; o atendente opera o guichê após autenticação; e o gestor administra usuários, guichês e relatórios.

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Frontend | React 19, Vite e React Router |
| Backend | Node.js 22 LTS e Express 5 |
| Banco de dados | MySQL 8.0 |
| Autenticação | JWT (access token de 15 min), refresh token rotativo em cookie HttpOnly e bcryptjs (custo 12) |
| Versionamento | Git e GitHub (`dev` e `main`) |

O backend utiliza Express e JavaScript também no frontend, reduzindo a troca de contexto da equipe. O driver `mysql2/promise` fornece transações e *prepared statements*. A fila é serializada por uma linha de controle bloqueada com `SELECT ... FOR UPDATE`, evitando que chamadas simultâneas recebam a mesma senha.

## Funcionalidades

- **Totem (`/totem`):** emissão anônima de SP (prioritária), SE (retirada de exames) ou SG (geral), comprovante para impressão e leitura por voz.
- **Painel (`/painel`):** cinco últimas chamadas, guichê de destino, destaque da chamada mais recente, atualização automática e áudio em português. O painel nunca exibe a próxima senha.
- **Atendente (`/login` e `/atendente`):** autenticação, seleção de guichê, chamada do próximo, segunda chamada, início, finalização e registro de não comparecimento. Um guichê só pode ter uma senha ativa.
- **Gestor (`/gestao`):** cadastro, edição, inativação e desidentificação de atendentes, além da gestão de guichês; resumo diário/mensal; relatório detalhado; auditoria; indicadores de desempenho; exportação CSV.
- **Expediente:** emissão e novas chamadas entre 7h e 17h, no fuso configurado. Atendimentos já iniciados podem ser finalizados após as 17h. Senhas ainda aguardando são marcadas para descarte com data e motivo `FIM_EXPEDIENTE`, sem um novo estado na máquina.
- **Auditoria:** cada transição da senha gera um evento append-only, com horário, atendente e guichê quando aplicável. Eventos de login, gestão e acesso a relatórios são registrados separadamente.

## Arquitetura

```mermaid
flowchart LR
    T[Totem - AC] -->|REST JSON| API
    P[Painel] -->|REST JSON| API
    A[Atendente - AA] -->|REST JSON| API
    G[Gestor] -->|REST JSON| API
    API[Express - AS] --> S[Services e regras de negócio]
    S -->|transações / prepared statements| DB[(MySQL 8.0)]
```

- **Frontend:** `pages/`, `components/`, `services/`, `utils/` e `contexto.js`.
- **Backend:** `routes → controllers → services → banco`, com autenticação e autorização em `middlewares/`.
- **Banco:** fonte única da verdade; a fila, os contadores e as transições são controlados no backend.

## Estrutura do repositório

```text
nassauTickets/
├── backend/
│   ├── database/
│   │   ├── migrations/
│   │   └── schema.sql
│   ├── scripts/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   └── tests/
├── docs/
│   ├── checklist-entrega-fase2.md
│   ├── guia-de-commits.md
│   ├── lgpd-e-retencao.md
│   ├── recuperacao-e-backup.md
│   ├── roteiro-apresentacao.md
│   ├── branding/
│   ├── mer/
│   ├── mockups/
│   ├── models/uml/
│   └── requirements/
├── frontend/
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── pages/
│       ├── services/
│       ├── styles/
│       └── utils/
├── .gitignore
├── LICENSE
└── README.md
```

## Pré-requisitos

- Node.js 22 LTS e npm;
- MySQL 8.0 ou MariaDB (incluído no XAMPP para Windows);
- Git.

Para configurar o ambiente no Windows sem instalar o MySQL separadamente, siga [`docs/instalacao-xampp.md`](docs/instalacao-xampp.md). O arquivo [`backend/database/instalar-xampp.sql`](backend/database/instalar-xampp.sql) cria o banco e as tabelas para uma instalação nova.

## Configuração inicial

### 1. Banco de dados

Para uma instalação nova, na raiz do repositório:

```bash
mysql -u root -p < backend/database/schema.sql
```

Para atualizar um banco que já foi criado na AV1, **faça backup primeiro** e execute uma única vez:

```bash
mysql -u root -p nassautickets < backend/database/migrations/002-fase2.sql
```

A migração pressupõe que o esquema da AV1 está aplicado e que há no máximo um gestor ativo. Caso existam vários gestores ativos, regularize os cadastros antes da migração.

Crie um usuário MySQL com privilégios mínimos:

```sql
CREATE USER 'nassau'@'localhost' IDENTIFIED BY 'defina_uma_senha_forte';
GRANT SELECT, INSERT, UPDATE, DELETE ON nassautickets.* TO 'nassau'@'localhost';
```

### 2. Variáveis de ambiente do backend

```bash
cd backend
cp .env.example .env
```

Edite `backend/.env` e informe as credenciais do MySQL, um `JWT_SECRET` aleatório com pelo menos 32 caracteres e os dados do primeiro gestor (`ADMIN_NAME`, `ADMIN_LOGIN`, `ADMIN_PASSWORD`). Não envie `.env` ao GitHub.

Crie o primeiro gestor (somente na primeira configuração):

```bash
npm install
npm run criar-gestor
```

A senha é armazenada como hash bcrypt com custo 12. Os guichês 1, 2 e 3 são criados pelo esquema; o gestor pode adicionar outros.

### 3. Dependências do frontend

Em outro terminal:

```bash
cd frontend
npm install
```

## Execução

Terminal 1:

```bash
cd backend
npm run dev
```

Terminal 2:

```bash
cd frontend
npm run dev
```

Acesse `http://localhost:5173`. A API fica em `http://localhost:3000/api/health`; o Vite encaminha `/api` para o backend durante o desenvolvimento.

## Rotas da aplicação

| Caminho | Acesso | Finalidade |
|---|---|---|
| `/` | Público | Página inicial |
| `/totem` | Público | Emissão de senha |
| `/painel` | Público | Últimas chamadas e áudio |
| `/login` | Público | Login de atendente/gestor |
| `/atendente` | Atendente autenticado | Operação do guichê |
| `/gestao` | Gestor | Cadastros e relatórios |

## API REST

Todas as respostas usam JSON, exceto respostas `204 No Content`. Endpoints protegidos usam `Authorization: Bearer <accessToken>`; a renovação utiliza cookie `HttpOnly`, `SameSite=Strict`.

| Método | Endpoint | Acesso | Descrição |
|---|---|---|---|
| GET | `/api/health` | Público | Estado da API e do banco |
| POST | `/api/senhas` | Público | Emite senha (`{ "tipo": "SP" }`) |
| GET | `/api/painel` | Público | Cinco últimas chamadas |
| POST | `/api/auth/login` | Público | Login |
| POST | `/api/auth/refresh` | Cookie de renovação | Renova access token e rotaciona refresh token |
| POST | `/api/auth/logout` | Cookie de renovação | Revoga refresh token |
| GET | `/api/auth/me` | Autenticado | Usuário da sessão |
| GET | `/api/atendente/status` | Atendente | Sessão, senha ativa e contagem por fila |
| GET | `/api/atendente/guiches-disponiveis` | Atendente | Guichês livres |
| POST / DELETE | `/api/atendente/sessao` | Atendente | Inicia/encerra sessão no guichê |
| POST | `/api/atendente/chamar` | Atendente | Chama próxima senha segundo o ciclo |
| POST | `/api/atendente/chamar-novamente` | Atendente | Registra a segunda chamada |
| POST | `/api/atendente/iniciar` | Atendente | Inicia o atendimento |
| POST | `/api/atendente/finalizar` | Atendente | Finaliza e libera o guichê |
| POST | `/api/atendente/nao-compareceu` | Atendente | Registra ausência após duas chamadas |
| GET / POST / PATCH | `/api/gestao/usuarios` | Gestor | Consulta, cadastra, atualiza, inativa e desidentifica atendentes |
| GET / POST / PATCH | `/api/gestao/guiches` | Gestor | Consulta, cadastra e atualiza guichês |
| GET | `/api/relatorios/resumo` | Gestor | Resumo diário ou mensal |
| GET | `/api/relatorios/detalhado` | Gestor | Detalhamento das senhas por intervalo |
| GET | `/api/relatorios/auditoria` | Gestor | Linha de auditoria por senha |
| GET | `/api/relatorios/desempenho` | Gestor | Espera, TM, volume por hora e produtividade |

## Testes

```bash
cd backend
npm test
```

Os testes automatizados cobrem a numeração, expediente, ciclo de prioridade, filas vazias e máquina de estados. O teste de concorrência em ambiente MySQL deve ser executado com dois ou mais atendentes autenticados e guichês ativos, realizando chamadas simultâneas; a transação bloqueia a linha única de `fila_controle` e a atualização condicional impede duplicidade.

## Regras de negócio principais

- Ciclo: `SP → SE → SG`, pulando tipos sem senhas aguardando; dentro de cada tipo, ordem de emissão.
- Cada tipo possui contador diário independente de `001` a `999`.
- Uma senha pode receber até duas chamadas; após a segunda, pode ser marcada `NAO_COMPARECEU`.
- Estados válidos: `EMITIDA → AGUARDANDO → CHAMADA → CHAMADA_NOVAMENTE → EM_ATENDIMENTO → ATENDIDA`, com saída alternativa para `NAO_COMPARECEU`.
- Qualquer guichê atende qualquer tipo; um guichê não pode manter duas senhas ativas.
- O TM dos relatórios é calculado a partir do tempo medido entre início e fim do atendimento.

Consulte `docs/requirements/` para os requisitos detalhados; `docs/guia-de-commits.md` para o fluxo de versionamento; `docs/recuperacao-e-backup.md` para recuperação; `docs/lgpd-e-retencao.md` para privacidade; e `docs/checklist-entrega-fase2.md` para a entrega pelo Teams.

## Membros

| Nome | Matrícula | Papel |
|---|---|---|
| Nícolas Tenório | 01888929 | Scrum Master / Desenvolvedor |
| Thiago Romero | 01839709 | Desenvolvedor / Testador |
| Emanuel Lucas Longman da Silva | 01839546 | Documentador / Desenvolvedor |

## Branches e fluxo de versionamento

- `dev`: todo o desenvolvimento e commits da equipe.
- `main`: versão estável; recebe as alterações somente por merge da `dev`.

Fluxo recomendado:

```bash
git switch dev
git pull origin dev
# implemente e teste em commits pequenos
git push origin dev

git switch main
git pull origin main
git merge --no-ff dev -m "chore: integra dev na main (entrega da Fase 2)"
git push origin main
```

Utilize Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`). Cada integrante deve enviar commits com sua própria conta GitHub. O repositório deve permanecer público e todos os participantes devem estar adicionados como colaboradores.

## Vídeo de apresentação

Grave um vídeo de até 1 minuto e coloque o arquivo na raiz do repositório (por exemplo, `apresentacao.mp4`). Um roteiro sugerido está em `docs/roteiro-apresentacao.md`.

## Licença

Distribuído sob a licença MIT. Consulte `LICENSE`.
