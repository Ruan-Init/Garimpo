# Como funciona o Garimpo — passo a passo

Este guia explica, sem pressa, o que o Garimpo faz em cada etapa — para
quem nunca viu o projeto entender tudo, do zero ao primeiro cliente.

## A ideia em uma frase

O Garimpo acha empresas que ainda não têm site, fala com elas no WhatsApp
como uma pessoa falaria e só chama o Ruan quando o cliente quer fechar.

## O fluxo completo

```
1. Garimpar  →  2. Abordar  →  3. Conversar  →  4. Handoff (Ruan fecha)
```

---

## 1. 🔍 Garimpar — achar empresas sem site

**Comando:**

```bash
npm start -- garimpar --nicho "salão de beleza"
```

**O que acontece por dentro:**

1. O app pega o nicho (ex.: "salão de beleza") e a cidade (padrão:
   Brasília/DF, configurável em `config/niches.json` ou com
   `--cidade "Cidade/UF"`).
2. Busca empresas desse nicho no **Google Places** — a Places API (New).
   Por isso a chave `GOOGLE_PLACES_API_KEY` é obrigatória: sem ela, o
   comando aborta com um erro claro e não busca nada.
3. Para cada empresa encontrada, avalia a presença online: quem não tem
   site próprio ganha o score mais alto e vira prioridade na fila.
4. Salva os leads novos em `data/leads.json`. Quem já está na base não é
   duplicado — a deduplicação é por telefone ou por nome + nicho.

**O que aparece no terminal:**

```
Garimpando 1 nicho(s) em Brasília/DF (até 10 por nicho)...
8 lead(s) novo(s) salvo(s). Total na base: 8.
```

**Variações úteis:**

```bash
# Vários nichos de uma vez
npm start -- garimpar --nicho "dentista" --nicho "restaurante" --nicho "pet shop"

# Outra cidade e mais empresas por nicho
npm start -- garimpar --nicho "barbearia" --cidade "Goiânia/GO" --limite 15
```

Sem `--nicho`, o app usa todos os nichos de `config/niches.json`. Sem
`--limite`, busca até 10 por nicho.

---

## 2. 💬 Abordar — a primeira mensagem

**Comando:**

```bash
npm start -- enviar
```

**O que acontece por dentro:**

1. O app verifica se está no **horário permitido**: segunda a sexta, das
   09:00 às 18:00 (configurável no `.env`). Fora desse horário, ele não
   envia nada e avisa no terminal.
2. Verifica o **limite diário** (padrão: 15 envios por dia). Se já atingiu,
   avisa e para.
3. Pega os próximos leads da fila (os de maior score primeiro, que ainda
   não foram contatados).
4. Conecta o WhatsApp. Na primeira execução, o terminal mostra um **QR
   Code** para escanear com o celular do Ruan (WhatsApp → Aparelhos
   conectados → Vincular um aparelho). Nas próximas vezes, a sessão já
   salva conecta sozinha.
5. Envia a primeira abordagem para cada lead, com uma **pausa aleatória
   de 60 a 180 segundos** entre um envio e outro.
6. Marca cada lead como `contatado` e salva a mensagem enviada na conversa
   daquele lead.

**O que aparece no terminal:**

```
Enviado para Clínica Sorriso (5561999998888).
Pausa de 97s antes do próximo...
Enviado para Restaurante Bom Sabor (5561988887777).
Envio finalizado: 2 de 2 mensagem(ns) enviada(s).
```

**A mensagem:** curta, natural, em pt-BR, personalizada com o nome da
empresa e o nicho — e sem preço na primeira abordagem. O app tem 3 versões
do texto e alterna entre elas, para não mandar mensagem idêntica para todo
mundo. Exemplos em [exemplos.md](exemplos.md).

**Se algo der errado:** se o WhatsApp não conectar, o comando avisa e não
envia nada. Se um número falhar, o app registra o erro, pula para o
próximo e continua.

---

## 3. 🤖 Conversar — responder quem respondeu

**Comando:**

```bash
npm start -- escutar
```

**O que acontece por dentro:**

1. O app fica ouvindo as respostas no WhatsApp (precisa ficar rodando —
   para parar, `Ctrl+C`).
2. Quando chega uma mensagem de um número que é lead, ele registra a
   mensagem na conversa daquele lead.
3. Aí ele decide, nesta ordem:
   - **Quer fechar?** Se a mensagem mostra intenção de fechar (pedir
     proposta, preço final, reunião para fechar), o agente **não responde
     o lead** — registra o handoff e pula para a etapa 4.
   - **Desistiu?** Se o lead diz que não tem interesse, o agente marca
     como `descartado` e para, sem responder.
   - **Conversa normal:** a IA gera uma resposta no tom do Ruan (curta,
     natural, em pt-BR), envia no WhatsApp e registra na conversa.
4. A cada 5 mensagens, o app atualiza o resumo da conversa — é esse resumo
   que o Ruan recebe no handoff.

**O que a IA pode fazer na conversa:**

- Tirar dúvidas sobre o serviço.
- Mostrar o portfólio do Ruan (https://portfolio-ruan-five.vercel.app/),
  com os projetos Kainde e PMS Enterprise.
- Informar os preços da tabela (`config/offer.json`), como valores
  "a partir de".

**O que a IA nunca faz:**

- Fechar preço final, prazo ou pagamento — isso é sempre do Ruan.
- Prometer algo que não está na tabela de ofertas.
- Responder leads que não estão na base, nem conversas que já estão em
  handoff (depois do handoff, só o Ruan fala com aquele lead).

---

## 4. 🤝 Handoff — o Ruan assume e fecha

Quando o lead quer fechar, o agente:

1. **Para de responder** aquele lead imediatamente.
2. Registra o handoff em `data/handoffs.json`, com empresa, contato,
   resumo da conversa e o que falta para fechar.
3. **Avisa o Ruan** de duas formas:
   - Mostra o handoff no console (terminal).
   - Se `NOTIFY_WEBHOOK_URL` estiver configurada no `.env`, envia um POST
     com o JSON do handoff para aquela URL (para automações que avisam o
     Ruan fora do terminal, ex.: mensagem no WhatsApp dele).

**O que aparece no terminal:**

```
Handoff registrado: Clínica Sorriso quer fechar. O Ruan assume daqui.
```

**O que o Ruan faz com o handoff:**

1. Abre o WhatsApp e continua a conversa com o lead.
2. Confirma o preço final, o prazo e a forma de pagamento.
3. Recebe os 50% de entrada e começa o projeto.

**Para ver os handoffs pendentes a qualquer momento:**

```bash
npm start -- status
```

O comando mostra quantos leads há por status, os handoffs aguardando o
Ruan e os próximos leads da fila de envio.

---

## 🗂️ E os dados, onde ficam?

Tudo fica no computador onde o app roda, na pasta `data/` (que não vai
para o git):

| Arquivo | O que guarda |
|---------|--------------|
| `data/leads.json` | Os leads, com status do funil: `novo`, `contatado`, `respondendo`, `qualificado`, `handoff`, `fechado`, `descartado` |
| `data/conversas.json` | As conversas, uma por lead, com mensagens, estado e resumo |
| `data/handoffs.json` | Os handoffs registrados, aguardando o Ruan |

Não edite esses arquivos na mão enquanto o app estiver rodando.

---

## ✅ Checklist de primeiro uso

- [ ] `git clone` + `npm install` + `npm run build`
- [ ] `.env` criado a partir do `.env.example`, com `AI_API_KEY` e
      `GOOGLE_PLACES_API_KEY` preenchidas
- [ ] Nichos confirmados em `config/niches.json`
- [ ] `npm start -- garimpar --nicho "seu nicho"` — primeiros leads na base
- [ ] `npm start -- enviar` — primeiras abordagens (lembre do QR Code na
      primeira vez)
- [ ] `npm start -- escutar` — deixe rodando para responder quem voltar
- [ ] `npm start -- status` — acompanhe leads e handoffs
