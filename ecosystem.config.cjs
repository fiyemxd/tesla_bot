/**
 * PM2 Ecosystem Configuration
 * Production ortamında bot'u çalıştırmak için PM2 kullanın
 * 
 * Kurulum:
 *   npm install -g pm2
 *   pm2 start ecosystem.config.cjs
 * 
 * Komutlar:
 *   pm2 start ecosystem.config.cjs    # Bot'u başlat
 *   pm2 stop tesla-bot                 # Bot'u durdur
 *   pm2 restart tesla-bot              # Bot'u yeniden başlat
 *   pm2 logs tesla-bot                 # Logları görüntüle
 *   pm2 status                         # Durumu kontrol et
 *   pm2 monit                          # Monitoring paneli
 */

module.exports = {
  apps: [{
    name: 'tesla-bot',
    script: './index.js',
    instances: 1,
    exec_mode: 'fork',
    autorestart: true,
    watch: false,
    max_memory_restart: '500M',
    env: {
      NODE_ENV: 'production',
      // Environment variables .env dosyasından yüklenecek
    },
    error_file: './logs/pm2-error.log',
    out_file: './logs/pm2-out.log',
    log_file: './logs/pm2-combined.log',
    time: true,
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    // Restart stratejisi
    min_uptime: '10s',
    max_restarts: 10,
    restart_delay: 4000,
    // Exponential backoff - crash olursa restart delay'i artır
    exp_backoff_restart_delay: 100,
    max_restart_delay: 30000, // Maksimum 30 saniye
    // Graceful shutdown
    kill_timeout: 5000,
    wait_ready: false,
    listen_timeout: 10000,
  }]
};

