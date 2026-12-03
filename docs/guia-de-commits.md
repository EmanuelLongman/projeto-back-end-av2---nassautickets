# Guia de commits — nassauTickets (Fase 2)

O histórico deve registrar trabalho real, em commits pequenos e objetivos. Cada integrante deve enviar commits usando a própria conta do GitHub. Não altere datas nem autoria dos commits.

## Padrão

Use Conventional Commits:

`tipo(escopo opcional): descrição objetiva no imperativo, em minúsculas`

| Tipo | Uso |
|---|---|
| `feat` | Nova funcionalidade |
| `fix` | Correção de comportamento ou regra |
| `test` | Inclusão ou ajuste de testes |
| `docs` | README, requisitos, diagramas e manuais |
| `chore` | Configuração, dependências e estrutura |

## Sugestões de commits da Fase 2

Use somente as mensagens correspondentes às alterações realmente realizadas:

1. `feat(backend): implementa autenticação e controle de acesso`
2. `feat(backend): adiciona sessões de atendentes por guichê`
3. `feat(backend): implementa transições do fluxo de atendimento`
4. `feat(backend): serializa chamadas concorrentes da fila`
5. `feat(backend): adiciona relatórios e indicadores de desempenho`
6. `feat(backend): registra auditoria e descarte no fim do expediente`
7. `feat(frontend): implementa operação real do atendente`
8. `feat(frontend): adiciona gestão de usuários e guichês`
9. `feat(frontend): integra relatórios e exportação CSV`
10. `fix(frontend): trata indisponibilidade e sincronização das telas`
11. `test(backend): amplia testes das regras de negócio`
12. `docs: atualiza documentação e roteiro de entrega da fase 2`

## Fluxo de branches

Todo desenvolvimento deve ocorrer primeiro na `dev`:

```bash
git switch dev
git pull origin dev
# desenvolva e valide as alterações
git add .
git commit -m "feat: descreve a funcionalidade realmente concluída"
git push origin dev
```

Quando a versão estiver revisada e testada, integre-a na `main` preservando o histórico:

```bash
git switch main
git pull origin main
git merge --no-ff dev -m "chore: integra dev na main (entrega da fase 2)"
git push origin main
```

Confira no GitHub se as duas branches continuam disponíveis e se o merge aparece no histórico da `main`.
