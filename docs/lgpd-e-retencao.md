# LGPD, privacidade e retenção — nassauTickets

## Controlador e contato

Este projeto é uma demonstração acadêmica. Antes de qualquer uso real, o laboratório deverá preencher e validar:

- **Controlador:** [NOME / RAZÃO SOCIAL DO LABORATÓRIO].
- **Finalidade:** organizar a emissão de senhas, a chamada e a prestação do atendimento; administrar os usuários internos; produzir indicadores e trilhas de auditoria.
- **Dados do cliente:** o totem não solicita nome, documento, telefone ou dado de saúde. A senha é anônima e não deve ser associada a prontuário ou resultado de exame.
- **Dados de atendentes:** nome e login, necessários à autenticação, operação, administração e auditoria.
- **Encarregado (DPO):** [NOME / CANAL DE CONTATO DO ENCARREGADO]. O controlador deve publicar o canal oficial para solicitações dos titulares.

A base legal e o aviso de privacidade aplicáveis devem ser definidos pelo controlador com orientação jurídica, conforme o contexto real do laboratório. Este documento não substitui avaliação jurídica.

## Minimização e acesso

- O cliente utiliza o totem sem autenticação e sem cadastro pessoal.
- Atendentes acessam apenas operações de guichê após login.
- Apenas o perfil gestor acessa relatórios e cadastros.
- Logs e relatórios operacionais usam o identificador do atendente quando necessário à auditoria; nomes e logins ficam restritos à gestão de usuários.
- Senhas de usuários são armazenadas com bcrypt, custo 12. Tokens de acesso têm curta duração e o refresh token é enviado em cookie HttpOnly/SameSite=Strict.

## Prazo de retenção

Política proposta para este protótipo: **12 meses** para os dados detalhados de atendimento. Após esse prazo, o controlador deverá executar processo revisado de anonimização ou descarte dos dados identificáveis, preservando apenas os indicadores agregados que não permitam reidentificação, quando permitido.

Os eventos de auditoria são append-only durante o período necessário à finalidade de responsabilização e segurança. O controlador deverá definir formalmente prazo e procedimento de arquivo/anonimização para esses eventos antes de produção. A exclusão física não deve ser feita manualmente em `eventos_senha`; a retenção deve ser implementada por processo administrativo e técnico controlado, documentado e testado.

## Solicitações dos titulares internos

Solicitações de acesso, correção e eliminação/anonymização de dados cadastrais de atendentes devem ser encaminhadas ao canal do encarregado indicado acima. A gestão pode corrigir nome/login e inativar a conta. Após aprovação do controlador, existe uma ação de desidentificação que substitui nome e login por identificadores neutros, desativa a conta, invalida os refresh tokens e preserva o ID técnico para manter as referências de auditoria. Isso é pseudonimização, não anonimização irreversível; o controlador deverá avaliar a necessidade de retenção e eventual anonimização posterior dos vínculos históricos.

## Itens pendentes antes de produção

1. Substituir os campos entre colchetes pelo controlador e canal de contato reais.
2. Validar a base legal e o aviso de privacidade com o encarregado/jurídico.
3. Aprovar e automatizar retenção, arquivo e descarte seguro.
4. Definir ambiente HTTPS, backups, controle de acesso administrativo e resposta a incidentes.
