import 'dotenv/config';
import app from './app.js';
import pool from './config/db.js';
import { descartarSenhasFimExpediente } from './services/expedienteService.js';

const PORT = Number(process.env.PORT ?? 3000);
const servidor = app.listen(PORT, () => console.log(`nassauTickets API em http://localhost:${PORT}`));

// Garante o descarte diário das senhas que permanecerem aguardando após 17h.
async function executarRotinaExpediente() {
  try {
    const quantidade = await descartarSenhasFimExpediente();
    if (quantidade) console.log(`[expediente] ${quantidade} senha(s) descartada(s) no fim do expediente.`);
  } catch (erro) { console.error('[expediente] falha ao descartar senhas:', erro.message); }
}
executarRotinaExpediente();
const rotina = setInterval(executarRotinaExpediente, 60_000);

function encerrar(sinal) {
  console.log(`${sinal} recebido, encerrando...`);
  clearInterval(rotina);
  servidor.close(async () => { await pool.end(); process.exit(0); });
}
process.on('SIGINT', () => encerrar('SIGINT'));
process.on('SIGTERM', () => encerrar('SIGTERM'));
