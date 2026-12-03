import 'dotenv/config';
import bcrypt from 'bcryptjs';
import pool from '../src/config/db.js';

const { ADMIN_NAME, ADMIN_LOGIN, ADMIN_PASSWORD } = process.env;
if (!ADMIN_NAME || !ADMIN_LOGIN || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
  console.error('Defina ADMIN_NAME, ADMIN_LOGIN e ADMIN_PASSWORD (mínimo 8 caracteres) no .env.');
  process.exitCode = 1;
} else {
  try {
    const [[existente]] = await pool.execute('SELECT id FROM usuarios WHERE eh_gestor = TRUE AND ativo = TRUE LIMIT 1');
    if (existente) throw new Error('Já existe um gestor ativo.');
    const hash = await bcrypt.hash(ADMIN_PASSWORD, 12);
    await pool.execute(
      'INSERT INTO usuarios (nome, login, senha_hash, eh_gestor, ativo) VALUES (?, ?, ?, TRUE, TRUE)',
      [ADMIN_NAME, ADMIN_LOGIN, hash],
    );
    console.log(`Gestor ${ADMIN_LOGIN} criado com sucesso.`);
  } catch (erro) {
    console.error(`Não foi possível criar o gestor: ${erro.message}`);
    process.exitCode = 1;
  } finally { await pool.end(); }
}
