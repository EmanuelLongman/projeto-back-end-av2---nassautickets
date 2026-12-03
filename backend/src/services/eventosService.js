export async function registrarEventoSenha(conn, senhaId, estado, atendenteId = null, guicheId = null, ocorridoEm = new Date()) {
  await conn.execute(
    'INSERT INTO eventos_senha (senha_id, estado, atendente_id, guiche_id, ocorrido_em) VALUES (?, ?, ?, ?, ?)',
    [senhaId, estado, atendenteId, guicheId, ocorridoEm],
  );
}

export async function registrarEventoSeguranca(conn, usuarioId, evento, detalhes = null) {
  await conn.execute(
    'INSERT INTO eventos_seguranca (usuario_id, evento, detalhes, ocorrido_em) VALUES (?, ?, ?, ?)',
    [usuarioId, evento, detalhes, new Date()],
  );
}
