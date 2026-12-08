# Garimpo

Agente de IA que prospecta clientes para um desenvolvedor front-end vender
sites e landing pages — do primeiro contato até o momento de fechar, quando
o atendimento passa para o Ruan.

> **Dono:** Ruan Carlos Espindola da Silva — dev Front-End Júnior
> (React, TypeScript, Next.js, WordPress), Brasília/DF.
> Portfólio: https://portfolio-ruan-five.vercel.app/

## Como funciona

O fluxo tem 4 etapas. O agente faz as 3 primeiras sozinho; na 4ª, ele para
e o Ruan assume.

```
garimpar → abordagem → conversa → handoff para o Ruan
```

1. **Garimpo** — busca empresas de um nicho em uma cidade no Google Places
   e salva como leads, com nome, telefone/WhatsApp e avaliação de presença
   online.
2. **Abordagem** — envia a primeira mensagem no WhatsApp de cada lead,
   respeitando limite diário, pausas entre envios e horário permitido.
3. **Conversa** — ouve as respostas e conversa com a IA: tira dúvidas,
   mostra o portfólio e qualifica o interesse.
4. **Handoff** — quando o lead demonstra intenção de fechar, o agente
   **para de responder**, registra o handoff e notifica o Ruan, que assume
   a conversa para confirmar preço final, prazo e pagamento.

Se o lead desistir, o agente marca como descartado e para de falar com ele.

## O que o Garimpo vende (preços confirmados)

Preços confirmados pelo Ruan em 2026-12-08 (também em `config/offer.json`).
O agente pode informar esses valores na conversa, mas **nunca fecha preço,
prazo ou pagamento sozinho** — isso é sempre do Ruan, no handoff.

| Produto | Preço |
| --- | --- |
| Landing page simples | a partir de R$ 900 |
| Landing page completa (formulário, WhatsApp, Pixel) | R$ 1.500 |
| Site institucional, até 5 páginas | a partir de R$ 1.900 |
| Loja virtual simples (WordPress/WooCommerce, catálogo com pedido via WhatsApp, sem pagamento online) | a partir de R$ 1.900 |
| Loja virtual completa (pagamento, frete, cupom) | a partir de R$ 3.500 |

- **Pagamento:** 50% na entrada, 50% na entrega.
- **Domínio e hospedagem:** por fora, combinados à parte.
- **Referência internacional (Fiverr):** sites full-stack React/Next.js
  US$ 95 / US$ 250 / US$ 550; sites WordPress/WooCommerce US$ 80 / US$ 200 /
  US$ 450. Esses valores em dólar valem para clientes de fora; no Brasil,
  valem os preços em reais da tabela acima.

## Instalação

Requisitos: **Node.js 20+** e npm.

```bash
git clone <repositório do projeto>
cd garimpo-ia
npm install
npm run build
```

Depois, configure o `.env` (abaixo) e rode os comandos. Para desenvolver
sem compilar a cada mudança: `npm run dev -- <comando>`.

## Configuração

### 1. Arquivo `.env`

Copie o exemplo e preencha:

```bash
cp .env.example .env
```

| Variável | Obrigatória? | Padrão | Para que serve |
| --- | --- | --- | --- |
| `AI_API_KEY` | **Sim** | — | Chave da API de IA usada para gerar as respostas da conversa. Sem ela, o comando `escutar` não funciona. |
| `AI_API_URL` | Não | `https://api.openai.com/v1` | URL base da API de IA (OpenAI ou outro provedor compatível). |
| `AI_MODEL` | Não | `gpt-4o-mini` | Modelo de IA usado nas conversas com os leads. |
| `GOOGLE_PLACES_API_KEY` | **Sim, para garimpar** | — | Chave da Places API (New) — Text Search. **Sem ela o `garimpar` não funciona**: o módulo de prospecção usa só o Google Places e aborta com erro claro se a chave faltar — não há busca na web como alternativa. Atenção: a Places API (Legacy) não pode mais ser ativada em projetos novos do Google Cloud desde outubro de 2026; a chave precisa ser da Places API (New). |
| `WHATSAPP_SESSION_DIR` | Não | `./auth_info` | Pasta onde fica salva a sessão do WhatsApp (pareamento por QR). |
| `NOTIFY_WEBHOOK_URL` | Não | — | URL que recebe um POST com o JSON do handoff quando um lead quer fechar. Serve para avisar o Ruan fora do terminal (ex.: automação que manda a mensagem no WhatsApp dele). Sem ela, o handoff só aparece no console e fica salvo em `data/handoffs.json`. |
| `LIMITE_DIARIO_ENVIOS` | Não | `15` | Máximo de primeiras abordagens por dia. |
| `PAUSA_MIN_SEG` / `PAUSA_MAX_SEG` | Não | `60` / `180` | Pausa aleatória entre um envio e outro, em segundos. |
| `HORARIO_INICIO` / `HORARIO_FIM` | Não | `09:00` / `18:00` | Janela de envio (segunda a sexta). Fora dela, o `enviar` não envia nada. |
| `CIDADE_PADRAO` | Não | `Brasília/DF` | Cidade usada quando nenhum `--cidade` é passado nem há cidade em `config/niches.json`. |

> Nunca commite o `.env` nem compartilhe chaves de API em mensagens ou
> prints. Se uma chave vazar, gere outra.

### 2. Configuração de operação (pasta `config/`)

- `config/niches.json` — cidade e nichos-alvo. Já existe uma lista inicial
  (salão de beleza, barbearia, restaurante, lanchonete, clínica de
  estética, dentista, pet shop, loja de roupas, academia, advocacia),
  **marcada como a confirmar pelo Ruan**.
- `config/offer.json` — ofertas e preços confirmados (a tabela acima).
- `config/messages.json` — textos-base das mensagens.

### 3. WhatsApp (primeira execução)

Na primeira vez que rodar `enviar` ou `escutar`, o terminal mostra um
**QR Code**: escaneie com o WhatsApp do Ruan (Aparelhos conectados). A
sessão fica salva em `WHATSAPP_SESSION_DIR` e nas próximas execuções não
precisa escanear de novo. Se a conexão falhar, apague a pasta da sessão e
escaneie o QR novamente.

## Como rodar

Todos os comandos usam `npm start -- <comando>` (após `npm run build`).
Sem comando, o app mostra a ajuda.

### Garimpar leads

```bash
# Um nicho, até 10 empresas (padrão)
npm start -- garimpar --nicho "salão de beleza"

# Vários nichos, outra cidade, outro limite por nicho
npm start -- garimpar --nicho "salão de beleza" --nicho "clínica odontológica" --cidade "Brasília/DF" --limite 15
```

Os leads novos são salvos na base; empresas que já estão lá não são
duplicadas (por telefone ou por nome + nicho). Sem a
`GOOGLE_PLACES_API_KEY`, o comando aborta com erro claro — veja a tabela
de variáveis acima.

### Enviar a primeira abordagem

```bash
# Envia para os próximos leads, até o limite diário
npm start -- enviar

# Até 20 envios nesta execução
npm start -- enviar --limite 20
```

O comando só envia no horário permitido (segunda a sexta, 09:00–18:00 por
padrão) e para quando o limite diário é atingido. Entre um envio e outro
há uma pausa aleatória. Se o WhatsApp não estiver conectado, o comando
avisa e não envia nada.

### Escutar e conversar

```bash
npm start -- escutar
```

Fica ouvindo as respostas no WhatsApp. Para cada mensagem: responde com a
IA, registra handoff quando o lead quer fechar (e para de responder
aquele lead) ou marca como descartado quando ele desiste. Para parar:
`Ctrl+C`.

### Ver o status

```bash
npm start -- status
```

Mostra quantos leads há por status, os handoffs aguardando o Ruan e os
próximos leads da fila de envio.

### Ajuda

```bash
npm start -- ajuda
```

## O que ainda falta do Ruan

Lista exata de pendências — sem elas, alguma parte do app não funciona:

- [ ] **Chave da API de IA (`AI_API_KEY`)** — sem ela, o `escutar` não
  responde os leads. É a pendência mais importante.
- [ ] **Chave da Places API (New) (`GOOGLE_PLACES_API_KEY`)** — sem ela, o
  `garimpar` não busca nenhuma empresa (não há alternativa sem a chave).
  A chave precisa ser da Places API (New); a versão Legacy não pode mais
  ser ativada em projetos novos do Google Cloud.
- [ ] **Parear o WhatsApp com o QR na primeira execução** — sem isso,
  `enviar` e `escutar` não conectam.
- [ ] **Confirmar os nichos-alvo** — a lista inicial em
  `config/niches.json` está marcada como a confirmar.

~~Preços em reais e preço de landing page~~ — **confirmados em 2026-12-08**
(ver tabela acima).

## Limites e segurança

O Garimpo foi feito para prospectar com calma, como uma pessoa faria.
Abusar é o caminho mais rápido para ter o número banido do WhatsApp.

- **Poucos envios por dia:** o limite diário padrão é 15. Não suba o
  limite só para "acelerar" — leads bons valem mais que volume.
- **Pausas entre envios:** o app espera de 60 a 180 segundos (aleatório)
  entre uma mensagem e outra. Não remova as pausas.
- **Horário permitido:** o app só envia em dias úteis, das 09:00 às 18:00
  (configurável). O `escutar` responde quando o lead escreve, a qualquer
  hora — isso é resposta, não prospecção.
- **Risco de banimento:** envios em massa, mensagens idênticas para muita
  gente e denúncias de spam podem levar ao bloqueio do número. Se o
  WhatsApp pedir verificação ou limitar a conta, pare e avise o Ruan.
- **O app nunca promete preço nem prazo sem o Ruan:** os preços da tabela
  podem ser informados, mas o fechamento (preço final, prazo e pagamento)
  é sempre do Ruan, no handoff.
- **Dados dos leads:** ficam só no computador onde o app roda
  (`data/`), não são enviados para nenhum serviço além da API de IA, do
  Google Places e do WhatsApp. Não compartilhe a base de leads com
  terceiros.

## Estrutura de pastas

```
garimpo-ia/
├── README.md
├── package.json          # scripts: build (tsc), dev (tsx), start (node dist/index.js)
├── tsconfig.json
├── .env.example          # modelo das variáveis de ambiente
├── config/
│   ├── niches.json       # cidade + nichos-alvo (a confirmar pelo Ruan)
│   ├── offer.json        # ofertas e preços confirmados
│   └── messages.json     # textos-base das mensagens
├── data/                 # base local (não commitar)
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
    │   ├── places.ts     # busca de empresas no Google Places
    │   └── scoring.ts    # avalia presença online e dá score ao lead
    ├── outreach/
    │   ├── templates.ts  # primeira abordagem, follow-up, resposta de portfólio
    │   ├── queue.ts      # limite diário, pausas, horário, seleção da fila
    │   └── sender.ts     # conexão WhatsApp (Baileys), envio e escuta
    ├── conversation/
    │   ├── engine.ts     # respostas da IA e resumo da conversa
    │   ├── prompts.ts    # prompt do sistema da IA
    │   └── closer.ts     # detecção de fechamento/desistência (canônica)
    └── handoff/
        ├── index.ts      # registro do handoff; reexporta a detecção de fechamento
        └── notify.ts     # avisa o Ruan: console, webhook e arquivo
```

### Uma decisão de arquitetura: onde vive a detecção de fechamento

A função `detectarIntencaoFechamento` é implementada em
`src/conversation/closer.ts` e **reexportada** por `src/handoff/index.ts`.
Assim a lógica existe num só lugar e não diverge com o tempo — quem
precisar dela importa de qualquer um dos dois módulos.

## Dados

- `data/leads.json` — leads garimpados, com status do funil (`novo`,
  `contatado`, `respondendo`, `qualificado`, `handoff`, `fechado`,
  `descartado`).
- `data/conversas.json` — conversas, uma por lead, com mensagens, estado
  e resumo.
- `data/handoffs.json` — handoffs registrados, com empresa, contato,
  resumo da conversa e o que falta para fechar. O tipo `Handoff` não tem
  campo de status: todo handoff registrado está aguardando o Ruan até ele
  resolver fora do app. O comando `status` lista todos eles.
- Não edite esses arquivos na mão enquanto o app estiver rodando.
