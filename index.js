import dotenv from 'dotenv';
import { startScheduler } from './scheduler.js';
import { sendTestNotification } from './notifier.js';

// Environment variables'ı yükle
dotenv.config();

// Gerekli environment variables kontrolü
const requiredEnvVars = ['TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID'];
const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

if (missingVars.length > 0) {
  console.error(`[${new Date().toISOString()}] HATA: Eksik environment variables: ${missingVars.join(', ')}`);
  console.error(`[${new Date().toISOString()}] Lütfen .env dosyasını oluşturun ve gerekli değişkenleri ekleyin.`);
  process.exit(1);
}

// Cron ifadesi (varsayılan: her 5 dakikada bir)
// Her 5 dakikada bir: '*/5 * * * *'
// Her 10 dakikada bir: '*/10 * * * *'
const CRON_EXPRESSION = process.env.CRON_EXPRESSION || '*/5 * * * *';

console.log('====================================');
console.log('🚗 Tesla Sipariş Monitoring Bot');
console.log('====================================');
console.log(`[${new Date().toISOString()}] Bot başlatılıyor...`);
console.log(`[${new Date().toISOString()}] Kontrol sıklığı: ${CRON_EXPRESSION}`);
console.log(`[${new Date().toISOString()}] Tesla URL: ${process.env.TESLA_ORDER_URL || 'https://www.tesla.com/tr_tr/modely/design'}`);
console.log('====================================\n');

// Test bildirimi gönder (opsiyonel)
if (process.env.SEND_TEST_NOTIFICATION === 'true') {
  console.log(`[${new Date().toISOString()}] Test bildirimi gönderiliyor...`);
  sendTestNotification().then(sent => {
    if (sent) {
      console.log(`[${new Date().toISOString()}] ✅ Test bildirimi başarıyla gönderildi`);
    } else {
      console.log(`[${new Date().toISOString()}] ⚠️ Test bildirimi gönderilemedi`);
    }
  });
}

// Zamanlayıcıyı başlat
startScheduler(CRON_EXPRESSION);

// Graceful shutdown
process.on('SIGINT', () => {
  console.log(`\n[${new Date().toISOString()}] Bot durduruluyor (SIGINT)...`);
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log(`\n[${new Date().toISOString()}] Bot durduruluyor (SIGTERM)...`);
  process.exit(0);
});

// SIGTRAP hatası için handler (Playwright browser crash'leri için)
process.on('SIGTRAP', () => {
  console.error(`\n[${new Date().toISOString()}] UYARI: SIGTRAP sinyali alındı. Bot yeniden başlatılacak...`);
  // PM2 otomatik restart yapacak
  process.exit(1);
});

// Uncaught exception handler
process.on('uncaughtException', (error) => {
  console.error(`\n[${new Date().toISOString()}] KRİTİK HATA (uncaughtException):`, error);
  console.error(`[${new Date().toISOString()}] Stack trace:`, error.stack);
  // PM2 otomatik restart yapacak
  process.exit(1);
});

// Unhandled rejection handler
process.on('unhandledRejection', (reason, promise) => {
  console.error(`\n[${new Date().toISOString()}] UYARI (unhandledRejection):`, reason);
  // Promise rejection'ları logla ama process'i sonlandırma (PM2 restart yapabilir)
});

