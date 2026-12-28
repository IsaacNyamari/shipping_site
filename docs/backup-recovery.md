# Backup and recovery

Every deployment backs up before migrating. Also schedule a daily backup (`crontab -e` as `deploy`):

```
15 2 * * * bash /var/www/eg-agri/current/deploy/backup.sh /var/www/eg-agri >> /var/www/eg-agri/shared/logs/backup.log 2>&1
```

Backups are kept 14 days in `shared/backups`. Copy them off the server. Store `APP_ENCRYPTION_KEY` and
`.env` securely and separately.

Restore:
```bash
bash current/deploy/restore.sh /var/www/eg-agri shared/backups/db-<stamp>.sql.gz shared/backups/uploads-<stamp>.tar.gz
```
Practise a restore on a staging copy before relying on it.
