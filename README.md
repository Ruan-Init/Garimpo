# ⛏️ Garimpo

> **Garimpa empresas sem site, conversa no WhatsApp e só te chama na hora de fechar.**

[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![WhatsApp](https://img.shields.io/badge/WhatsApp-Baileys-25D366?logo=whatsapp&logoColor=white)](https://github.com/WhiskeySockets/Baileys)

O **Garimpo** é um agente de IA que prospecta clientes para um desenvolvedor
front-end vender **sites e landing pages**. Ele faz sozinho as três primeiras
etapas do trabalho — achar empresas, puxar conversa e convencer — e **para
na hora de fechar**, quando quem assume é o Ruan.

> 👤 **Feito por:** Ruan Carlos Espindola da Silva — dev Front-End Júnior
> (React, TypeScript, Next.js, WordPress), Brasília/DF.
> 🖼️ **Portfólio:** https://portfolio-ruan-five.vercel.app/

---

## ⚡ Começo rápido

```bash
# 1. Baixar o projeto
git clone https://github.com/Ruan-Init/garimpo.git
cd garimpo

# 2. Instalar as dependências
npm install

# 3. Configurar as chaves (veja "O que você precisa" abaixo)
cp .env.example .env

# 4. Compilar
npm run build

# 5. Rodar — sem comando, mostra a ajuda
npm start -- ajuda
```

Depois é só seguir o fluxo: **garimpar → enviar → escutar**.

```bash
npm start -- garimpar --nicho "salão de beleza"   # acha empresas do nicho
npm start -- enviar                               # aborda os leads no WhatsApp
npm start -- escutar                              # conversa com quem responder
npm start -- status                               # vê leads, handoffs e a fila
```

> 💡 Desenvolvendo? Use `npm run dev -- <comando>` e não precisa compilar
> a cada mudança.

---

## 🔄 Como funciona

```mermaid
flowchart LR
    A[🔍 Garimpar] --> B[💬 Abordar]
    B --> C[🤖 Conversar]
    C --> D[🤝 Handoff]
    D --> E[👤 Ruan fecha]
```

| # | Etapa | Quem faz | O que acontece |
|---|-------|----------|----------------|
| 1 | 🔍 **Garimpar** | o agente | Busca empresas de um nicho na cidade no Google Places e salva como leads — nome, telefone/WhatsApp e avaliação da presença online. Sem site = lead bom. |
| 2 | 💬 **Abordar** | o agente | Envia a primeira mensagem no WhatsApp de cada lead, com limite diário, pausas entre envios e só em horário permitido. |
| 3 | 🤖 **Conversar** | o agente | Ouve as respostas e conversa com a IA: tira dúvidas, mostra o portfólio e qualifica o interesse. |
| 4 | 🤝 **Handoff** | o Ruan | Quando o lead demonstra intenção de fechar, o agente **para de responder**, registra o handoff e avisa o Ruan, que assume para confirmar preço final, prazo e pagamento. |

Se o lead desistir, o agente marca como descartado e para de falar com ele.
E se alguém responder fora da base de leads, o agente simplesmente ignora.

---

## 💰 O que o Garimpo vende

Preços confirmados pelo Ruan em 2026-12-08 (também em `config/offer.json`).
O agente pode informar esses valores na conversa, mas **nunca fecha preço,
prazo ou pagamento sozinho** — isso é sempre do Ruan, no handoff.

| Produto | Preço | O que inclui |
|---------|-------|--------------|
| Landing page simples | a partir de **R$ 900** | Página única, focada em apresentação e captação de contato |
| Landing page completa | **R$ 1.500** | Com formulário, botão de WhatsApp e Pixel instalado |
| Site institucional | a partir de **R$ 1.900** | Até 5 páginas |
| Loja virtual simples | a partir de **R$ 1.900** | WordPress/WooCommerce, catálogo com pedido via WhatsApp, sem pagamento online |
| Loja virtual completa | a partir de **R$ 3.500** | Pagamento online, cálculo de frete e cupom de desconto |

- 💳 **Pagamento:** 50% na entrada, 50% na entrega.
- 🌐 **Domínio e hospedagem:** por fora, combinados à parte.
- 🌎 **Referência internacional (Fiverr):** sites full-stack React/Next.js
  US$ 95 / US$ 250 / US$ 550; sites WordPress/WooCommerce US$ 80 / US$ 200 /
  US$ 450. Esses valores em dólar valem para clientes de fora; no Brasil,
  valem os preços em reais da tabela acima.

---

## 🧰 O que você precisa

Antes de rodar, três coisas precisam estar prontas:

### 1. Chave da API de IA — `AI_API_KEY` ⭐ a mais importante

Sem ela, o comando `escutar` não consegue responder os leads.

- **Onde conseguir:** crie uma chave em
  [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
  (conta OpenAI) — ou use outro provedor compatível, ajustando
  `AI_API_URL` e `AI_MODEL` no `.env`.
- **Padrão do app:** modelo `gpt-4o-mini`, pela URL da OpenAI.
- **No `.env`:** `AI_API_KEY=sua-chave-aqui`

### 2. Chave do Google Places — `GOOGLE_PLACES_API_KEY`

Sem ela, o `garimpar` não busca nenhuma empresa (não há alternativa sem
a chave).

- **Onde conseguir:** no [Google Cloud Console](https://console.cloud.google.com/),
  crie um projeto, ative a **Places API (New)** e crie uma chave de API em
  *APIs e serviços → Credenciais*.
- ⚠️ **Atenção:** a Places API (Legacy) **não pode mais ser ativada** em
  projetos novos do Google Cloud desde outubro de 2026. A chave precisa ser
  da **Places API (New)** — o app já usa o endpoint novo.
- **No `.env`:** `GOOGLE_PLACES_API_KEY=sua-chave-aqui`
- O Google pode pedir verificação da conta (telefone e pagamento) antes de
  a chave funcionar de fato.

### 3. Parear o WhatsApp com o QR Code 📱

- Na primeira vez que rodar `enviar` ou `escutar`, o terminal mostra um
  **QR Code**.
- Escaneie com o WhatsApp do Ruan: *Aparelhos conectados → Vincular um
  aparelho*.
- A sessão fica salva (pasta `WHATSAPP_SESSION_DIR`, padrão `./auth_info`)
  e nas próximas execuções não precisa escanear de novo.
- Se a conexão falhar, apague a pasta da sessão e escaneie o QR novamente.

> 🔒 **Nunca commite o `.env` nem compartilhe chaves de API em mensagens
> ou prints.** Se uma chave vazar, gere outra.

### Outras variáveis (opcionais)

| Variável | Padrão | Para que serve |
|----------|--------|----------------|
| `AI_API_URL` | `https://api.openai.com/v1` | URL base da API de IA |
| `AI_MODEL` | `gpt-4o-mini` | Modelo de IA das conversas |
| `WHATSAPP_SESSION_DIR` | `./auth_info` | Onde fica salva a sessão do WhatsApp |
| `NOTIFY_WEBHOOK_URL` | — | URL que recebe um POST com o JSON do handoff (ex.: automação que avisa o Ruan no WhatsApp). Sem ela, o handoff só aparece no console e fica salvo em `data/handoffs.json` |
| `LIMITE_DIARIO_ENVIOS` | `15` | Máximo de primeiras abordagens por dia |
| `PAUSA_MIN_SEG` / `PAUSA_MAX_SEG` | `60` / `180` | Pausa aleatória entre envios, em segundos |
| `HORARIO_INICIO` / `HORARIO_FIM` | `09:00` / `18:00` | Janela de envio (segunda a sexta) |
| `CIDADE_PADRAO` | `Brasília/DF` | Cidade usada quando nenhum `--cidade` é passado |

### Configuração de operação (pasta `config/`)

- `config/niches.json` — cidade e nichos-alvo. Lista inicial: salão de
  beleza, barbearia, restaurante, lanchonete, clínica de estética,
  dentista, pet shop, loja de roupas, academia e advocacia — **a confirmar
  pelo Ruan**.
- `config/offer.json` — ofertas e preços confirmados (a tabela acima).
- `config/messages.json` — textos-base das mensagens.

---

## 💬 Exemplo de conversa

> *Exemplo ilustrativo, com mensagens no estilo real do app — não é uma
> conversa que aconteceu de verdade.*

```
🤖 Garimpo (primeira abordagem)
Oi, tudo bem? Aqui é o Ruan, sou desenvolvedor front-end aqui de
Brasília. Vi que a Clínica Sorriso ainda não tem um site e pensei em
falar com vocês — eu crio sites e landing pages para clínicas
odontológicas. Se fizer sentido, te mostro uns projetos meus.

🏢 Lead
Oi! A gente tava pensando nisso mesmo. Quanto custa um site?

🤖 Garimpo
Depende do que vocês precisam — um site institucional, com até 5
páginas, sai a partir de R$ 1.900. Quer que eu te mostre como ficaria
um pra vocês? Tenho meu portfólio aqui:
https://portfolio-ruan-five.vercel.app/

🏢 Lead
Gostei! Pode me passar uma proposta fechada?

🤖 Garimpo  ⏸️ para de responder e registra o handoff

📣 Handoff para o Ruan
A Clínica Sorriso quer fechar. Resumo da conversa e contato prontos
em data/handoffs.json — agora é com você: preço final, prazo e
pagamento.
```

---

## 🗂️ Comandos em detalhe

### 🔍 Garimpar leads

```bash
# Um nicho, até 10 empresas (padrão)
npm start -- garimpar --nicho "salão de beleza"

# Vários nichos, outra cidade, outro limite por nicho
npm start -- garimpar --nicho "salão de beleza" --nicho "clínica odontológica" --cidade "Brasília/DF" --limite 15
```

Os leads novos são salvos na base; empresas que já estão lá não são
duplicadas (por telefone ou por nome + nicho). Sem a
`GOOGLE_PLACES_API_KEY`, o comando aborta com erro claro.

### 💬 Enviar a primeira abordagem

```bash
# Envia para os próximos leads, até o limite diário
npm start -- enviar

# Até 20 envios nesta execução
npm start -- enviar --limite 20
```

Só envia no horário permitido (segunda a sexta, 09:00–18:00 por padrão) e
para quando o limite diário é atingido. Entre um envio e outro há uma
pausa aleatória. Se o WhatsApp não estiver conectado, avisa e não envia nada.

### 🤖 Escutar e conversar

```bash
npm start -- escutar
```

Fica ouvindo as respostas no WhatsApp. Para cada mensagem: responde com a
IA, registra handoff quando o lead quer fechar (e para de responder aquele
lead) ou marca como descartado quando ele desiste. Para parar: `Ctrl+C`.

### 📊 Ver o status

```bash
npm start -- status
```

Mostra quantos leads há por status, os handoffs aguardando o Ruan e os
próximos leads da fila de envio.

---

## 🛡️ Limites e boas práticas

O Garimpo foi feito para prospectar com calma, como uma pessoa faria.
Abusar é o caminho mais rápido para ter o número banido do WhatsApp.

- **Poucos envios por dia:** o limite diário padrão é **15**. Não suba o
  limite só para "acelerar" — leads bons valem mais que volume.
- **Pausas entre envios:** o app espera de 60 a 180 segundos (aleatório)
  entre uma mensagem e outra. Não remova as pausas.
- **Horário permitido:** o app só envia em dias úteis, das 09:00 às 18:00
  (configurável). O `escutar` responde quando o lead escreve, a qualquer
  hora — isso é resposta, não prospecção.
- **Mensagens variadas:** a primeira abordagem tem 3 versões e o app
  alterna entre elas, para não mandar texto idêntico para todo mundo.
- **Risco de banimento:** envios em massa, mensagens idênticas para muita
  gente e denúncias de spam podem levar ao bloqueio do número. Se o
  WhatsApp pedir verificação ou limitar a conta, pare e avise o Ruan.
- **O app nunca promete preço nem prazo sem o Ruan:** os preços da tabela
  podem ser informados, mas o fechamento (preço final, prazo e pagamento)
  é sempre do Ruan, no handoff.
- **Dados dos leads:** ficam só no computador onde o app roda (`data/`),
  não são enviados para nenhum serviço além da API de IA, do Google Places
  e do WhatsApp. Não compartilhe a base de leads com terceiros.

---

## ❓ Perguntas frequentes

**O agente fecha a venda sozinho?**
Não. Ele conversa, tira dúvidas e qualifica o interesse — mas quando o
lead quer fechar, ele para de responder e chama o Ruan. Preço final,
prazo e pagamento são sempre do Ruan.

**E se o lead disser que não tem interesse?**
O agente marca como descartado e para de falar com ele. Sem insistência.

**Preciso deixar o computador ligado o tempo todo?**
Para o `escutar` responder, sim — ele precisa estar rodando. O `garimpar`
e o `enviar` são comandos pontuais: rodou, terminou, pode fechar.

**Posso mudar os preços ou os nichos?**
Sim. Preços em `config/offer.json`, nichos e cidade em
`config/niches.json`, textos das mensagens em `config/messages.json`. Não
precisa mexer no código.

**O app funciona em outra cidade?**
Sim. Passe `--cidade "Sua Cidade/UF"` no `garimpar` ou mude
`CIDADE_PADRAO` no `.env` / a cidade em `config/niches.json`.

---

## 🗂️ Estrutura de pastas

```
garimpo/
├── README.md             # este arquivo
├── docs/
│   ├── como-funciona.md  # passo a passo detalhado
│   └── exemplos.md       # exemplos de abordagem por nicho
├── package.json          # scripts: build (tsc), dev (tsx), start (node dist/index.js)
├── tsconfig.json
├── .env.example          # modelo das variáveis de ambiente
├── config/
│   ├── niches.json       # cidade + nichos-alvo (a confirmar pelo Ruan)
│   ├── offer.json        # ofertas e preços confirmados
│   └── messages.json     # textos-base das mensagens
├── data/                 # base local (não vai para o git)
│   ├── leads.json        # leads garimpados
│   ├── conversas.json    # conversas com os leads
│   └── handoffs.json     # handoffs registrados, aguardando o Ruan
└── src/
    ├── index.ts          # CLI principal (garimpar, enviar, escutar, status, ajuda)
    ├── types.ts          # tipos compartilhados (Lead, Conversa, Handoff, ...)
    ├── config.ts         # carrega configuração, mensagens e ofertas
    ├── store.ts          # persiste leads, conversas e handoffs em data/
    ├── prospecting/
    │   ├── index.ts      # orquestra o garimpo (busca, avalia, deduplica, salva)
    │   ├── places.ts     # busca de empresas no Google Places (API New)
    │   └── scoring.ts    # avalia presença online e dá score ao lead
    ├── outreach/
    │   ├── templates.ts  # primeira abordagem, follow-up, resposta de portfólio
    │   ├── queue.ts      # limite diário, pausas, horário, seleção da fila
    │   └── sender.ts     # conexão WhatsApp (Baileys), envio e escuta
    ├── conversation/
    │   ├── engine.ts     # respostas da IA e resumo da conversa
    │   ├── prompts.ts    # prompt do sistema da IA
    │   └── closer.ts     # detecção de fechamento/desistência
    └── handoff/
        ├── index.ts      # registro do handoff; reexporta a detecção de fechamento
        └── notify.ts     # avisa o Ruan: console, webhook e arquivo
```

### Uma decisão de arquitetura: onde vive a detecção de fechamento

A função `detectarIntencaoFechamento` é implementada em
`src/conversation/closer.ts` e **reexportada** por `src/handoff/index.ts`.
Assim a lógica existe num só lugar e não diverge com o tempo — quem
precisar dela importa de qualquer um dos dois módulos.

## 💾 Dados

- `data/leads.json` — leads garimpados, com status do funil (`novo`,
  `contatado`, `respondendo`, `qualificado`, `handoff`, `fechado`,
  `descartado`).
- `data/conversas.json` — conversas, uma por lead, com mensagens, estado
  e resumo.
- `data/handoffs.json` — handoffs registrados, com empresa, contato,
  resumo da conversa e o que falta para fechar. Todo handoff registrado
  está aguardando o Ruan até ele resolver fora do app. O comando `status`
  lista todos eles.
- Não edite esses arquivos na mão enquanto o app estiver rodando.
