# Instalação local com XAMPP (Windows)

Este guia permite executar o projeto sem instalar um servidor MySQL separadamente. O XAMPP inclui MariaDB e phpMyAdmin. O backend usa o driver `mysql2`, compatível com MariaDB.

## 1. Instalar e iniciar o banco

1. Instale o XAMPP para Windows pelo site oficial: https://www.apachefriends.org/.
2. Abra o **XAMPP Control Panel**.
3. Clique em **Start** na linha **MySQL** (no XAMPP, o serviço usa MariaDB).
4. Confirme que o serviço ficou ativo. O Apache não é necessário para executar o React ou o backend; ele só é útil para abrir o phpMyAdmin pelo painel.

## 2. Criar as tabelas

1. Com o MySQL/MariaDB ativo, clique em **Admin** na linha MySQL para abrir o phpMyAdmin.
2. Abra a aba **Importar**.
3. Selecione `backend/database/instalar-xampp.sql`.
4. Clique em **Importar/Executar** e aguarde a confirmação.

O script cria o banco `nassautickets`, todas as tabelas e os três guichês iniciais. Use-o somente para uma instalação nova. Não o importe sobre um banco AV1 existente; nesse caso, faça backup e use a migração documentada em `backend/database/migrations/002-fase2.sql`.

## 3. Configurar o backend

Dentro da pasta `backend`, copie `.env.xampp.example` para um novo arquivo chamado `.env`. No Windows PowerShell:

```powershell
Copy-Item .env.xampp.example .env
```

Se o XAMPP estiver usando a configuração padrão (usuário `root` sem senha), mantenha `DB_USER=root` e `DB_PASSWORD=` vazio. Se você definiu senha para o root, coloque-a depois de `DB_PASSWORD=`.

Altere `JWT_SECRET` para um valor aleatório próprio com pelo menos 32 caracteres e sem espaços. Altere também `ADMIN_PASSWORD`; ela é a senha de acesso ao sistema para o gestor e não é a senha do banco de dados.

Depois, no terminal do VS Code, dentro de `backend`:

```powershell
npm install
npm run criar-gestor
npm run dev
```

O cadastro do gestor deve ser criado apenas uma vez. Se o comando informar que já existe um gestor ativo, não execute novamente.

## 4. Iniciar o frontend

Abra outro terminal do VS Code e execute:

```powershell
cd frontend
npm install
npm run dev
```

Abra o endereço local informado pelo Vite, normalmente `http://localhost:5173`.

## 5. Verificar o backend

Abra `http://localhost:3000/api/health`. A resposta deve indicar que a API está funcionando e conectada ao banco.

## Solução de problemas

- **ECONNREFUSED / conexão recusada:** confirme que o MySQL do XAMPP está iniciado e que `DB_PORT` corresponde à porta configurada no XAMPP (normalmente `3306`).
- **Access denied:** confira `DB_USER` e `DB_PASSWORD`. A configuração padrão do XAMPP costuma usar `root` sem senha, mas isso pode variar.
- **Unknown database:** importe `backend/database/instalar-xampp.sql` pelo phpMyAdmin.
- **Porta 3306 ocupada:** outro serviço de banco pode estar usando a porta. Não altere a porta às cegas; verifique a configuração do XAMPP e atualize `DB_PORT` para a porta real.
