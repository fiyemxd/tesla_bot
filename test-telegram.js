import dotenv from 'dotenv';
import { sendTestNotification, sendNotification } from './notifier.js';

// Environment variables'ı yükle
dotenv.config();

console.log('====================================');
console.log('🧪 Telegram Bildirim Test Modülü');
console.log('====================================\n');

// Environment variables kontrolü
const token = process.env.TELEGRAM_BOT_TOKEN;
const chatId = process.env.TELEGRAM_CHAT_ID;

console.log(`[${new Date().toISOString()}] Environment Variables Kontrolü:`);
console.log(`  - TELEGRAM_BOT_TOKEN: ${token ? '✅ Ayarlandı (' + token.substring(0, 10) + '...)' : '❌ Bulunamadı'}`);
console.log(`  - TELEGRAM_CHAT_ID: ${chatId ? '✅ Ayarlandı (' + chatId + ')' : '❌ Bulunamadı'}`);
console.log('');

if (!token || !chatId) {
  console.error('❌ HATA: Telegram bot token veya chat ID eksik!');
  console.error('Lütfen .env dosyasını kontrol edin ve gerekli değişkenleri ekleyin.\n');
  process.exit(1);
}

// Test bildirimi gönder
console.log(`[${new Date().toISOString()}] Test bildirimi gönderiliyor...\n`);

try {
  const success = await sendTestNotification();
  
  if (success) {
    console.log('\n====================================');
    console.log('✅ BAŞARILI!');
    console.log('====================================');
    console.log('Telegram bildirimi başarıyla gönderildi!');
    console.log('Telegram uygulamanızı kontrol edin.\n');
    
    // Ek test: AVAILABLE bildirimi
    console.log(`[${new Date().toISOString()}] Ek test: AVAILABLE bildirimi gönderiliyor...\n`);
    await new Promise(resolve => setTimeout(resolve, 1000)); // 1 saniye bekle
    
    const availableSuccess = await sendNotification(true);
    if (availableSuccess) {
      console.log('✅ AVAILABLE bildirimi de başarıyla gönderildi!\n');
    }
    
    process.exit(0);
  } else {
    console.log('\n====================================');
    console.log('❌ BAŞARISIZ!');
    console.log('====================================');
    console.log('Telegram bildirimi gönderilemedi.');
    console.log('Lütfen şunları kontrol edin:');
    console.log('  1. Bot token doğru mu?');
    console.log('  2. Chat ID doğru mu?');
    console.log('  3. Bot\'a mesaj gönderme izni var mı?');
    console.log('  4. İnternet bağlantısı çalışıyor mu?\n');
    process.exit(1);
  }
} catch (error) {
  console.error('\n====================================');
  console.error('❌ HATA OLUŞTU!');
  console.error('====================================');
  console.error('Hata detayı:', error.message);
  console.error('\nTam hata:');
  console.error(error);
  console.error('');
  process.exit(1);
}

