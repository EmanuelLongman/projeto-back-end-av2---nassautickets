# Modelo Entidade-Relacionamento — nassauTickets (Fase 2)

```mermaid
erDiagram
  USUARIOS ||--o{ SENHAS : atende
  GUICHES ||--o{ SENHAS : recebe
  SENHAS ||--o{ EVENTOS_SENHA : registra
  USUARIOS ||--o{ EVENTOS_SENHA : executa
  GUICHES ||--o{ EVENTOS_SENHA : identifica
  USUARIOS ||--o{ SESSOES_ATENDENTE : inicia
  GUICHES ||--o{ SESSOES_ATENDENTE : ocupa
  USUARIOS ||--o{ REFRESH_TOKENS : autentica
  USUARIOS ||--o{ EVENTOS_SEGURANCA : audita
  USUARIOS {
    int id PK
    varchar nome
    varchar login UK
    varchar senha_hash
    boolean eh_gestor
    boolean ativo
  }
  GUICHES {
    int id PK
    int numero UK
    boolean ativo
  }
  SENHAS {
    bigint id PK
    char numero UK
    enum tipo
    smallint sequencia
    date data_ref
    enum estado
    datetime emitida_em
    datetime primeira_chamada_em
    datetime segunda_chamada_em
    datetime inicio_atendimento_em
    datetime fim_atendimento_em
    datetime descartada_em
    varchar motivo_descarte
  }
  EVENTOS_SENHA {
    bigint id PK
    bigint senha_id FK
    varchar estado
    datetime ocorrido_em
    int atendente_id FK
    int guiche_id FK
  }
  SESSOES_ATENDENTE {
    bigint id PK
    int usuario_id FK
    int guiche_id FK
    datetime iniciada_em
    datetime encerrada_em
  }
  REFRESH_TOKENS {
    bigint id PK
    int usuario_id FK
    char token_hash UK
    datetime expira_em
    datetime revogado_em
  }
  EVENTOS_SEGURANCA {
    bigint id PK
    int usuario_id FK
    varchar evento
    varchar detalhes
    datetime ocorrido_em
  }
```

A tabela `contadores_senha` mantém o sequencial diário por tipo. `fila_controle` contém uma linha de controle que é bloqueada com `SELECT ... FOR UPDATE` para serializar chamadas concorrentes. Eventos de senha são append-only; `descartada_em` e `motivo_descarte` registram o descarte sem introduzir um novo estado na máquina.
