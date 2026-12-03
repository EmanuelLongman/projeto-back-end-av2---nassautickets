# Recuperação, backup e disponibilidade

## Verificação de saúde

A API disponibiliza `GET /api/health`, que testa a conexão com o MySQL. Responde `200` quando API e banco estão acessíveis e `503` quando o banco está indisponível.

## Comportamento esperado nas telas

- **Totem:** desabilita novas emissões enquanto a API/banco estiver fora, exibe “Sistema temporariamente indisponível. Dirija-se à recepção.” e tenta reconectar em intervalos de 5 segundos. Não gera senhas localmente.
- **Painel:** mantém as últimas chamadas recebidas, informa que os dados podem estar desatualizados e continua consultando a API. Depois da reconexão, anuncia somente chamadas novas.
- **Atendente:** preserva a senha exibida, bloqueia as ações durante a indisponibilidade e tenta sincronizar o estado do servidor periodicamente.
- **Backend:** não guarda o estado de fila em memória; ao reiniciar, recupera os dados persistidos no MySQL.

## Backup diário

Use `backend/scripts/backup-mysql.sh` com as variáveis do `backend/.env`. O script gera um arquivo compactado com data/hora. Configure-o no `cron` do servidor e restrinja permissões do diretório de backup.

Exemplo de agendamento para 02:00:

```cron
0 2 * * * /caminho/nassauTickets/backend/scripts/backup-mysql.sh >> /var/log/nassautickets-backup.log 2>&1
```

## Restauração

1. Pare o backend para evitar novas gravações durante a restauração.
2. Identifique o backup íntegro e confirme a data/hora.
3. Descompacte e restaure em banco de recuperação primeiro; valide tabelas e integridade.
4. Com autorização do responsável, restaure no banco operacional.
5. Inicie o backend e confira `GET /api/health`, totem, painel e guichê.
6. Registre a ocorrência e o ponto/horário do backup usado.

Metas propostas pela especificação: RPO de até 24 horas e RTO de até 1 hora. É necessário testar periodicamente a restauração para confirmar essas metas.

## Reinício automático do backend

O arquivo `backend/ecosystem.config.cjs` fornece configuração para PM2. Após instalar PM2, execute:

```bash
cd backend
pm2 start ecosystem.config.cjs
pm2 save
```

Em servidores Linux, configure `pm2 startup` conforme a saída do comando para iniciar o processo após reinicialização da máquina.
