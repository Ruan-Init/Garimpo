// Adaptador de WhatsApp com Baileys (@whiskeysockets/baileys).
// Usa a sessão salva em WHATSAPP_SESSION_DIR (padrão ./auth_info),
// então o pareamento por QR só é preciso na primeira vez.

import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
} from '@whiskeysockets/baileys';
import qrcode from 'qrcode-terminal';

/**
 * Conecta no WhatsApp Web e retorna o socket.
 *
 * Como funciona o pareamento: na primeira execução não existe sessão
 * salva, então o Baileys gera um QR Code e a gente mostra ele no
 * terminal. É só abrir o WhatsApp no celular, ir em Aparelhos
 * conectados > Conectar um aparelho e escanear o QR. Depois disso a
 * sessão fica salva na pasta WHATSAPP_SESSION_DIR e nas próximas
 * vezes conecta direto, sem QR.
 */
export async function conectarWhatsApp(): Promise<any> {
  const pastaSessao = process.env.WHATSAPP_SESSION_DIR ?? './auth_info';

  // Carrega (ou cria) as credenciais da sessão nessa pasta.
  const { state, saveCreds } = await useMultiFileAuthState(pastaSessao);
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    // O QR é mostrado manualmente abaixo, com qrcode-terminal.
    printQRInTerminal: false,
  });

  // Salva as credenciais sempre que elas mudarem (ex.: novo pareamento).
  sock.ev.on('creds.update', saveCreds);

  // Espera a conexão abrir de fato antes de devolver o socket.
  await new Promise<void>((resolve, reject) => {
    const aoAtualizarConexao = (update: any) => {
      const { connection, lastDisconnect, qr } = update;

      // Mostra o QR no terminal quando precisar parear.
      if (qr) {
        console.log('Escaneie o QR Code abaixo com o WhatsApp do celular:');
        qrcode.generate(qr, { small: true });
      }

      if (connection === 'open') {
        console.log('WhatsApp conectado.');
        sock.ev.off('connection.update', aoAtualizarConexao);
        resolve();
      }

      if (connection === 'close') {
        sock.ev.off('connection.update', aoAtualizarConexao);
        const codigo = (lastDisconnect?.error as any)?.output?.statusCode;
        if (codigo === DisconnectReason.loggedOut) {
          reject(
            new Error(
              'Sessão do WhatsApp expirada (desconectado). Apague a pasta de sessão e pareie de novo escaneando o QR Code.',
            ),
          );
        } else {
          reject(new Error('A conexão com o WhatsApp fechou antes de abrir. Tente de novo.'));
        }
      }
    };

    sock.ev.on('connection.update', aoAtualizarConexao);
  });

  return sock;
}

/**
 * Normaliza um número de telefone para o formato do WhatsApp:
 * só dígitos, com +55 e DDD 61 quando faltarem.
 * Ex.: "(61) 99999-8888" -> "5561999998888"; "999998888" -> "5561999998888".
 */
export function normalizarNumero(numero: string): string {
  const digitos = numero.replace(/\D/g, '');

  // Já tem DDI 55 + DDD + número.
  if (digitos.startsWith('55') && digitos.length >= 12) return digitos;
  // Tem DDD + número (10 ou 11 dígitos): só falta o 55.
  if (digitos.length === 10 || digitos.length === 11) return `55${digitos}`;
  // Só o número, sem DDD: assume Brasília (61).
  if (digitos.length === 8 || digitos.length === 9) return `5561${digitos}`;

  return digitos;
}

/**
 * Envia uma mensagem de texto e retorna o id da mensagem enviada.
 */
export async function enviarMensagemWhatsApp(
  sock: any,
  numero: string,
  texto: string,
): Promise<string> {
  const jid = `${normalizarNumero(numero)}@s.whatsapp.net`;
  const enviada = await sock.sendMessage(jid, { text: texto });
  return enviada.key.id ?? '';
}

/**
 * Escuta mensagens recebidas e chama `aoReceber(numero, texto)` para cada uma.
 * Ignora mensagens enviadas por nós mesmos e mensagens de status.
 * O número vem sem o sufixo @s.whatsapp.net.
 */
export function escutarMensagens(
  sock: any,
  aoReceber: (numero: string, texto: string) => Promise<void>,
): void {
  sock.ev.on('messages.upsert', async ({ messages }: any) => {
    for (const msg of messages ?? []) {
      if (!msg.message || msg.key.fromMe) continue;

      const jid: string = msg.key.remoteJid ?? '';
      // Ignora atualizações de status (stories).
      if (jid === 'status@broadcast') continue;

      const texto =
        msg.message.conversation ??
        msg.message.extendedTextMessage?.text ??
        msg.message.imageMessage?.caption ??
        '';
      if (!texto) continue;

      const numero = jid.replace('@s.whatsapp.net', '');
      await aoReceber(numero, texto);
    }
  });
}
