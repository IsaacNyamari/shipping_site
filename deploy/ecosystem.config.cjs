// One process: the in-memory cache and rate limits assume it (see docs/architecture.md).
const app = process.env.APP_DIR || '/var/www/eg-agri';

module.exports = {
  apps: [
    {
      name: 'eg-agri',
      cwd: `${app}/current/server`,
      script: 'dist/index.js',
      node_args: `--env-file=${app}/shared/.env`,
      instances: 1,
      exec_mode: 'fork',
      env: { NODE_ENV: 'production', APP_COMMIT: process.env.APP_COMMIT || '' },
      max_memory_restart: '600M',
      out_file: `${app}/shared/logs/out.log`,
      error_file: `${app}/shared/logs/error.log`,
      time: true,
    },
  ],
};
