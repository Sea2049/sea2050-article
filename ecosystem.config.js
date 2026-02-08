module.exports = {
  apps: [
    {
      name: 'pip-next',
      script: 'node_modules/.bin/next',
      args: 'start',
      exec_mode: 'fork', // 单实例，保证 cron 唯一
      instances: 1,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      error_file: '/var/log/pm2/pip-error.log',
      out_file: '/var/log/pm2/pip-out.log',
      merge_logs: true,
    },
  ],
}
