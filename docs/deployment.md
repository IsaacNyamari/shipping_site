# Server deployment (Linux VPS)

## Once
1. Install Node 22+, MySQL 8 or MariaDB (with `mysql` and `mysqldump`), Nginx, certbot, and `sudo npm i -g pm2`.
2. Create an unprivileged `deploy` user and add the workflow's public key to its `authorized_keys`.
   `node`, `npm`, `pm2` and `mysqldump` must be on its non-interactive SSH PATH.
3. Create the database:
   ```bash
   sudo mysql
   CREATE DATABASE eg_agri CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'eg'@'localhost' IDENTIFIED BY 'a-long-random-password';
   GRANT ALL PRIVILEGES ON eg_agri.* TO 'eg'@'localhost';
   ```
4. Create directories and environment:
   ```bash
   sudo mkdir -p /var/www/eg-agri/shared && sudo chown -R deploy: /var/www/eg-agri
   nano /var/www/eg-agri/shared/.env && chmod 600 /var/www/eg-agri/shared/.env
   ```
5. Configure Nginx from `deploy/nginx.conf.example` and obtain certificates with certbot.
6. Configure GitHub (see github-cicd.md), then push to `main` or run the Deploy workflow.
7. After the first deployment:
   ```bash
   cd /var/www/eg-agri/current
   npm run db:seed && npm run admin:create && npm run images:import
   pm2 startup   # run the command it prints, then: pm2 save
   ```

## Operations
- Logs: `pm2 logs eg-agri` or `shared/logs/`. Add rotation with `pm2 install pm2-logrotate`.
- Health: `curl https://your-domain/api/health`.
- Restart after editing `.env`: `pm2 restart eg-agri`.
- Rollback: `bash current/deploy/rollback.sh /var/www/eg-agri <commit-sha>`. The last five releases are kept.

## Staging
Use a separate directory, database and port with `SITE_ENV=staging`, and add HTTP authentication in Nginx.
