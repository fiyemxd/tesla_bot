import dotenv from 'dotenv';
import { getHealthStats } from './scheduler.js';
import { sendHealthCheckNotification } from './notifier.js';

dotenv.config();

/**
 * Heartbeat Telegram Bildirimi Test Script
 * Bu script, heartbeat mesajını hemen Telegram'a gönderir
 */

console.log('====================================');
console.log('💓 HEARTBEAT TELEGRAM TEST');
console.log('====================================\n');

// Gerekli environment variables kontrolü
const requiredEnvVars = ['TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID'];
const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

if (missingVars.length > 0) {
  console.error(`❌ HATA: Eksik environment variables: ${missingVars.join(', ')}`);
  console.error(`Lütfen .env dosyasını oluşturun ve gerekli değişkenleri ekleyin.`);
  process.exit(1);
}

try {
  console.log('📊 Mevcut istatistikler alınıyor...');
  const stats = getHealthStats();
  
  console.log('✅ İstatistikler alındı:');
  console.log(JSON.stringify(stats, null, 2));
  console.log('');
  
  console.log('📱 Telegram\'a heartbeat bildirimi gönderiliyor...');
  console.log('');
  
  const sent = await sendHealthCheckNotification(stats);
  
  if (sent) {
    console.log('');
    console.log('====================================');
    console.log('✅ HEARTBEAT BİLDİRİMİ GÖNDERİLDİ!');
    console.log('====================================');
    console.log('\n📱 Telegram\'ınızı kontrol edin - heartbeat mesajı gönderildi.');
    console.log('');
  } else {
    console.log('');
    console.log('====================================');
    console.log('❌ BİLDİRİM GÖNDERİLEMEDİ');
    console.log('====================================');
    console.log('\n⚠️ Telegram bildirimi gönderilemedi. Lütfen hata mesajlarını kontrol edin.');
    console.log('');
    process.exit(1);
  }
  
} catch (error) {
  console.error('❌ HATA:', error.message);
  console.error(error.stack);
  process.exit(1);
}

console.log('====================================');
console.log('✅ TEST TAMAMLANDI');
console.log('====================================\n');

