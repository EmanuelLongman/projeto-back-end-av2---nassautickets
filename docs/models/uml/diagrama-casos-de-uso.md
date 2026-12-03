# Diagrama de casos de uso — nassauTickets

```mermaid
flowchart LR
  AC[Cliente] --> T1((Emitir senha))
  AC --> T2((Consultar painel))
  AA[Atendente] --> A1((Autenticar))
  AA --> A2((Selecionar guichê))
  AA --> A3((Chamar próximo))
  AA --> A4((Chamar novamente))
  AA --> A5((Iniciar atendimento))
  AA --> A6((Finalizar atendimento))
  AA --> A7((Registrar não comparecimento))
  G[Gestor] --> G1((Gerenciar atendentes))
  G --> G2((Gerenciar guichês))
  G --> G3((Consultar relatórios))
  G --> G4((Exportar CSV))
  AS[Agente Sistema] --> S1((Gerar numeração))
  AS --> S2((Aplicar fila e prioridades))
  AS --> S3((Registrar auditoria))
  AS --> S4((Descartar fila às 17h))
```

O diagrama resume as interações dos três agentes previstos no documento da disciplina. As regras de prioridade, concorrência e estados são aplicadas no backend.
