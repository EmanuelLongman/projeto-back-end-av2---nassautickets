-- MIGRAÇÃO AV1 -> FASE 2
-- Faça backup do banco antes de executar. Execute uma única vez no banco existente.
USE nassautickets;

ALTER TABLE senhas ADD COLUMN motivo_descarte VARCHAR(40) NULL AFTER descartada_em;
ALTER TABLE senhas
  MODIFY emitida_em DATETIME(3) NOT NULL,
  MODIFY primeira_chamada_em DATETIME(3) NULL,
  MODIFY segunda_chamada_em DATETIME(3) NULL,
  MODIFY inicio_atendimento_em DATETIME(3) NULL,
  MODIFY fim_atendimento_em DATETIME(3) NULL,
  MODIFY descartada_em DATETIME(3) NULL;
ALTER TABLE usuarios ADD COLUMN gestor_ativo TINYINT GENERATED ALWAYS AS (CASE WHEN eh_gestor = 1 AND ativo = 1 THEN 1 ELSE NULL END) STORED;
ALTER TABLE usuarios ADD UNIQUE KEY uq_unico_gestor_ativo (gestor_ativo);
INSERT IGNORE INTO guiches (numero, ativo) VALUES (1, TRUE), (2, TRUE), (3, TRUE);

ALTER TABLE eventos_senha
  MODIFY ocorrido_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  MODIFY estado VARCHAR(40) NOT NULL,
  ADD KEY idx_evento_senha_ocorrido (senha_id, ocorrido_em),
  ADD CONSTRAINT fk_evento_atendente FOREIGN KEY (atendente_id) REFERENCES usuarios(id),
  ADD CONSTRAINT fk_evento_guiche FOREIGN KEY (guiche_id) REFERENCES guiches(id);

CREATE TABLE sessoes_atendente (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT UNSIGNED NOT NULL,
  guiche_id INT UNSIGNED NOT NULL,
  iniciada_em DATETIME(3) NOT NULL,
  encerrada_em DATETIME(3) NULL,
  usuario_ativo INT UNSIGNED GENERATED ALWAYS AS (CASE WHEN encerrada_em IS NULL THEN usuario_id ELSE NULL END) STORED,
  guiche_ativo INT UNSIGNED GENERATED ALWAYS AS (CASE WHEN encerrada_em IS NULL THEN guiche_id ELSE NULL END) STORED,
  UNIQUE KEY uq_sessao_usuario_ativo (usuario_ativo),
  UNIQUE KEY uq_sessao_guiche_ativo (guiche_ativo),
  CONSTRAINT fk_sessao_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
  CONSTRAINT fk_sessao_guiche FOREIGN KEY (guiche_id) REFERENCES guiches(id)
) ENGINE=InnoDB;

CREATE TABLE refresh_tokens (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expira_em DATETIME(3) NOT NULL,
  revogado_em DATETIME(3) NULL,
  criado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT fk_refresh_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
  KEY idx_refresh_usuario (usuario_id, revogado_em)
) ENGINE=InnoDB;

CREATE TABLE eventos_seguranca (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT UNSIGNED NULL,
  evento VARCHAR(60) NOT NULL,
  detalhes VARCHAR(255) NULL,
  ocorrido_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY idx_seguranca_data (ocorrido_em),
  CONSTRAINT fk_seguranca_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
) ENGINE=InnoDB;

DROP TRIGGER IF EXISTS trg_eventos_senha_sem_update;
DROP TRIGGER IF EXISTS trg_eventos_senha_sem_delete;
DELIMITER //
CREATE TRIGGER trg_eventos_senha_sem_update
BEFORE UPDATE ON eventos_senha FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'eventos_senha e append-only';
END//
CREATE TRIGGER trg_eventos_senha_sem_delete
BEFORE DELETE ON eventos_senha FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'eventos_senha e append-only';
END//
DELIMITER ;
