-- nassauTickets - esquema completo para MySQL 8.0
CREATE DATABASE IF NOT EXISTS nassautickets
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE nassautickets;

CREATE TABLE IF NOT EXISTS usuarios (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  login VARCHAR(50) NOT NULL UNIQUE,
  senha_hash VARCHAR(255) NOT NULL,
  eh_gestor BOOLEAN NOT NULL DEFAULT FALSE,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  gestor_ativo TINYINT GENERATED ALWAYS AS (CASE WHEN eh_gestor = 1 AND ativo = 1 THEN 1 ELSE NULL END) STORED,
  criado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  atualizado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_unico_gestor_ativo (gestor_ativo)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS guiches (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  numero TINYINT UNSIGNED NOT NULL UNIQUE,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS senhas (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  numero CHAR(12) NOT NULL UNIQUE,
  tipo ENUM('SP','SG','SE') NOT NULL,
  sequencia SMALLINT UNSIGNED NOT NULL,
  data_ref DATE NOT NULL,
  estado ENUM('EMITIDA','AGUARDANDO','CHAMADA','CHAMADA_NOVAMENTE','EM_ATENDIMENTO','ATENDIDA','NAO_COMPARECEU') NOT NULL,
  guiche_id INT UNSIGNED NULL,
  atendente_id INT UNSIGNED NULL,
  emitida_em DATETIME(3) NOT NULL,
  primeira_chamada_em DATETIME(3) NULL,
  segunda_chamada_em DATETIME(3) NULL,
  inicio_atendimento_em DATETIME(3) NULL,
  fim_atendimento_em DATETIME(3) NULL,
  descartada_em DATETIME(3) NULL,
  motivo_descarte VARCHAR(40) NULL,
  UNIQUE KEY uq_senha_dia (data_ref, tipo, sequencia),
  KEY idx_fila (data_ref, estado, tipo, sequencia),
  KEY idx_senha_data_estado (data_ref, estado),
  CONSTRAINT fk_senha_guiche FOREIGN KEY (guiche_id) REFERENCES guiches(id),
  CONSTRAINT fk_senha_atendente FOREIGN KEY (atendente_id) REFERENCES usuarios(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS eventos_senha (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  senha_id BIGINT UNSIGNED NOT NULL,
  estado VARCHAR(40) NOT NULL,
  ocorrido_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  atendente_id INT UNSIGNED NULL,
  guiche_id INT UNSIGNED NULL,
  KEY idx_evento_senha (senha_id, ocorrido_em),
  CONSTRAINT fk_evento_senha FOREIGN KEY (senha_id) REFERENCES senhas(id),
  CONSTRAINT fk_evento_atendente FOREIGN KEY (atendente_id) REFERENCES usuarios(id),
  CONSTRAINT fk_evento_guiche FOREIGN KEY (guiche_id) REFERENCES guiches(id)
) ENGINE=InnoDB;

-- O histórico é append-only: a aplicação nunca altera nem apaga eventos.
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

CREATE TABLE IF NOT EXISTS contadores_senha (
  tipo ENUM('SP','SG','SE') NOT NULL,
  data_ref DATE NOT NULL,
  ultimo_seq SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (tipo, data_ref)
) ENGINE=InnoDB;

-- Uma única linha bloqueada em transação serializa chamadas simultâneas.
CREATE TABLE IF NOT EXISTS fila_controle (
  id TINYINT UNSIGNED PRIMARY KEY,
  data_ref DATE NULL,
  ultimo_tipo ENUM('SP','SE','SG') NULL
) ENGINE=InnoDB;
INSERT IGNORE INTO fila_controle (id) VALUES (1);

-- Não permite dois atendentes ativos no mesmo guichê nem duas sessões do mesmo atendente.
CREATE TABLE IF NOT EXISTS sessoes_atendente (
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

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expira_em DATETIME(3) NOT NULL,
  revogado_em DATETIME(3) NULL,
  criado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT fk_refresh_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
  KEY idx_refresh_usuario (usuario_id, revogado_em)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS eventos_seguranca (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT UNSIGNED NULL,
  evento VARCHAR(60) NOT NULL,
  detalhes VARCHAR(255) NULL,
  ocorrido_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY idx_seguranca_data (ocorrido_em),
  CONSTRAINT fk_seguranca_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
) ENGINE=InnoDB;

-- Guichês iniciais para a demonstração; o gestor pode cadastrar outros.
INSERT IGNORE INTO guiches (numero, ativo) VALUES (1, TRUE), (2, TRUE), (3, TRUE);
