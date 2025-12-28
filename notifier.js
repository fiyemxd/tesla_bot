import TelegramBot from 'node-telegram-bot-api';
import dotenv from 'dotenv';

dotenv.config();

let bot = null;

/**
 * Telegram bot'u başlatır
 */
function initializeBot() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  
  if (!token || !chatId) {
    console.warn(`[${new Date().toISOString()}] UYARI: Telegram bot token veya chat ID bulunamadı. Bildirimler gönderilemeyecek.`);
    return null;
  }
  
  try {
    bot = new TelegramBot(token, { polling: false });
    console.log(`[${new Date().toISOString()}] Telegram bot başlatıldı`);
    return bot;
  } catch (error) {
    console.error(`[${new Date().toISOString()}] HATA: Telegram bot başlatılamadı:`, error.message);
    return null;
  }
}

/**
 * Tesla sipariş durumu değişikliği bildirimi gönderir
 * @param {boolean} isAvailable - Sipariş durumu
 * @returns {Promise<boolean>} true = bildirim gönderildi
 */
export async function sendNotification(isAvailable) {
  if (!bot) {
    bot = initializeBot();
    if (!bot) {
      return false;
    }
  }
  
  const chatId = process.env.TELEGRAM_CHAT_ID;
  
  if (!chatId) {
    console.warn(`[${new Date().toISOString()}] UYARI: Telegram chat ID bulunamadı`);
    return false;
  }
  
  try {
    const teslaUrl = process.env.TESLA_ORDER_URL || 'https://www.tesla.com/tr_tr/modely/design';
    const message = isAvailable
      ? `🚗 *Tesla Sipariş Durumu*\n\n✅ Sipariş şu anda *MÜMKÜN*!\n\nHemen web sitesini kontrol edin:\n${teslaUrl}`
      : '🚗 *Tesla Sipariş Durumu*\n\n❌ Sipariş şu anda *MÜMKÜN DEĞİL*';
    
    await bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
    console.log(`[${new Date().toISOString()}] Bildirim gönderildi: ${isAvailable ? 'AVAILABLE' : 'UNAVAILABLE'}`);
    return true;
  } catch (error) {
    console.error(`[${new Date().toISOString()}] HATA: Telegram bildirimi gönderilemedi:`, error.message);
    // Markdown hatası varsa, HTML parse mode dene
    if (error.message.includes('parse entities')) {
      try {
        const teslaUrl = process.env.TESLA_ORDER_URL || 'https://www.tesla.com/tr_tr/modely/design';
        const message = isAvailable
          ? `🚗 <b>Tesla Sipariş Durumu</b>\n\n✅ Sipariş şu anda <b>MÜMKÜN</b>!\n\nHemen web sitesini kontrol edin:\n${teslaUrl}`
          : '🚗 <b>Tesla Sipariş Durumu</b>\n\n❌ Sipariş şu anda <b>MÜMKÜN DEĞİL</b>';
        
        await bot.sendMessage(chatId, message, { parse_mode: 'HTML' });
        console.log(`[${new Date().toISOString()}] Bildirim gönderildi (HTML mode): ${isAvailable ? 'AVAILABLE' : 'UNAVAILABLE'}`);
        return true;
      } catch (htmlError) {
        console.error(`[${new Date().toISOString()}] HATA: HTML mode ile de gönderilemedi:`, htmlError.message);
        return false;
      }
    }
    return false;
  }
}

/**
 * Test bildirimi gönderir
 * @returns {Promise<boolean>}
 */
export async function sendTestNotification() {
  if (!bot) {
    bot = initializeBot();
    if (!bot) {
      return false;
    }
  }
  
  const chatId = process.env.TELEGRAM_CHAT_ID;
  
  if (!chatId) {
    console.warn(`[${new Date().toISOString()}] UYARI: Telegram chat ID bulunamadı`);
    return false;
  }
  
  try {
    const message = '🧪 *Test Bildirimi*\n\nTesla bot çalışıyor ve bildirimler aktif!';
    await bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
    console.log(`[${new Date().toISOString()}] Test bildirimi gönderildi`);
    return true;
  } catch (error) {
    console.error(`[${new Date().toISOString()}] HATA: Test bildirimi gönderilemedi:`, error.message);
    return false;
  }
}

/**
 * Heartbeat/Health check istatistiklerini Telegram'a gönderir (günlük istatistikler dahil)
 * @param {Object} stats - İstatistik objesi
 * @returns {Promise<boolean>}
 */
export async function sendHealthCheckNotification(stats) {
  if (!bot) {
    bot = initializeBot();
    if (!bot) {
      return false;
    }
  }
  
  const chatId = process.env.TELEGRAM_CHAT_ID;
  
  if (!chatId) {
    console.warn(`[${new Date().toISOString()}] UYARI: Telegram chat ID bulunamadı`);
    return false;
  }
  
  try {
    // Uptime hesapla
    const uptimeMs = new Date() - new Date(stats.startTime);
    const uptimeHours = Math.floor(uptimeMs / (1000 * 60 * 60));
    const uptimeMinutes = Math.floor((uptimeMs % (1000 * 60 * 60)) / (1000 * 60));
    const uptimeDays = Math.floor(uptimeHours / 24);
    const uptimeHoursRemainder = uptimeHours % 24;
    
    // Success rate hesapla
    const successRate = stats.totalChecks > 0 
      ? ((stats.successfulChecks / stats.totalChecks) * 100).toFixed(2) 
      : 0;
    
    // Ortalama kontrol süresi
    const avgCheckDuration = stats.totalChecks > 0 && stats.totalCheckDuration
      ? Math.round(stats.totalCheckDuration / stats.totalChecks)
      : (stats.lastCheckDuration || 0);
    
    // Tarih formatla
    const today = new Date();
    const dateStr = today.toLocaleDateString('tr-TR', { 
      day: '2-digit', 
      month: '2-digit', 
      year: 'numeric' 
    });
    
    // Mesaj oluştur - Heartbeat + Günlük İstatistikler
    let message = `💓 *Heartbeat & Günlük İstatistik Raporu*\n`;
    message += `📅 *Tarih:* ${dateStr}\n\n`;
    
    // Uptime
    message += `⏱️ *Çalışma Süresi:*\n`;
    if (uptimeDays > 0) {
      message += `   ${uptimeDays} gün, ${uptimeHoursRemainder} saat, ${uptimeMinutes} dakika\n\n`;
    } else if (uptimeHours > 0) {
      message += `   ${uptimeHours} saat, ${uptimeMinutes} dakika\n\n`;
    } else {
      message += `   ${uptimeMinutes} dakika\n\n`;
    }
    
    // Kontrol İstatistikleri
    message += `📈 *Kontrol İstatistikleri:*\n`;
    message += `   ✅ Toplam Kontrol: ${stats.totalChecks}\n`;
    message += `   ✅ Başarılı: ${stats.successfulChecks} (${successRate}%)\n`;
    message += `   ❌ Başarısız: ${stats.failedChecks}\n`;
    message += `   ⏱️ Ortalama Süre: ${avgCheckDuration}ms\n\n`;
    
    // Bildirim İstatistikleri
    message += `📨 *Bildirim İstatistikleri:*\n`;
    message += `   📬 Gönderilen Bildirim: ${stats.notificationsSent}\n\n`;
    
    // Son kontrol
    if (stats.lastCheckTime) {
      const lastCheck = new Date(stats.lastCheckTime);
      const lastCheckStr = lastCheck.toLocaleString('tr-TR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      message += `🕐 *Son Kontrol:* ${lastCheckStr}\n`;
    } else {
      message += `🕐 *Son Kontrol:* Henüz yapılmadı\n`;
    }
    
    if (stats.lastCheckDuration !== null) {
      message += `⏱️ Son Kontrol Süresi: ${stats.lastCheckDuration}ms\n`;
    }
    
    message += `\n🤖 Bot sağlıklı çalışıyor!`;
    
    // Markdown ile gönder
    try {
      await bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
      console.log(`[${new Date().toISOString()}] Heartbeat & Günlük istatistik bildirimi Telegram'a gönderildi`);
      return true;
    } catch (markdownError) {
      // Markdown hatası varsa HTML ile dene
      if (markdownError.message.includes('parse entities')) {
        const htmlMessage = message
          .replace(/\*([^*]+)\*/g, '<b>$1</b>')
          .replace(/\n/g, '\n');
        await bot.sendMessage(chatId, htmlMessage, { parse_mode: 'HTML' });
        console.log(`[${new Date().toISOString()}] Heartbeat & Günlük istatistik bildirimi Telegram'a gönderildi (HTML mode)`);
        return true;
      }
      throw markdownError;
    }
  } catch (error) {
    console.error(`[${new Date().toISOString()}] HATA: Heartbeat bildirimi gönderilemedi:`, error.message);
    return false;
  }
}

/**
 * Günlük istatistikleri Telegram'a gönderir
 * @param {Object} stats - İstatistik objesi
 * @returns {Promise<boolean>}
 */
export async function sendDailyStats(stats) {
  if (!bot) {
    bot = initializeBot();
    if (!bot) {
      return false;
    }
  }
  
  const chatId = process.env.TELEGRAM_CHAT_ID;
  
  if (!chatId) {
    console.warn(`[${new Date().toISOString()}] UYARI: Telegram chat ID bulunamadı`);
    return false;
  }
  
  try {
    // Uptime hesapla
    const uptimeMs = new Date() - new Date(stats.startTime);
    const uptimeHours = Math.floor(uptimeMs / (1000 * 60 * 60));
    const uptimeMinutes = Math.floor((uptimeMs % (1000 * 60 * 60)) / (1000 * 60));
    const uptimeDays = Math.floor(uptimeHours / 24);
    const uptimeHoursRemainder = uptimeHours % 24;
    
    // Success rate hesapla
    const successRate = stats.totalChecks > 0 
      ? ((stats.successfulChecks / stats.totalChecks) * 100).toFixed(2) 
      : 0;
    
    // Ortalama kontrol süresi (eğer varsa)
    const avgCheckDuration = stats.lastCheckDuration 
      ? `${stats.lastCheckDuration}ms` 
      : 'Henüz hesaplanamadı';
    
    // Tarih formatla
    const today = new Date();
    const dateStr = today.toLocaleDateString('tr-TR', { 
      day: '2-digit', 
      month: '2-digit', 
      year: 'numeric' 
    });
    
    // Mesaj oluştur
    let message = `📊 *Günlük İstatistik Raporu*\n`;
    message += `📅 *Tarih:* ${dateStr}\n\n`;
    
    message += `⏱️ *Çalışma Süresi:*\n`;
    if (uptimeDays > 0) {
      message += `   ${uptimeDays} gün, ${uptimeHoursRemainder} saat, ${uptimeMinutes} dakika\n\n`;
    } else if (uptimeHours > 0) {
      message += `   ${uptimeHours} saat, ${uptimeMinutes} dakika\n\n`;
    } else {
      message += `   ${uptimeMinutes} dakika\n\n`;
    }
    
    message += `📈 *Kontrol İstatistikleri:*\n`;
    message += `   ✅ Toplam Kontrol: ${stats.totalChecks}\n`;
    message += `   ✅ Başarılı: ${stats.successfulChecks} (${successRate}%)\n`;
    message += `   ❌ Başarısız: ${stats.failedChecks}\n`;
    message += `   ⏱️ Ortalama Süre: ${avgCheckDuration}\n\n`;
    
    message += `📨 *Bildirim İstatistikleri:*\n`;
    message += `   📬 Gönderilen Bildirim: ${stats.notificationsSent}\n\n`;
    
    if (stats.lastCheckTime) {
      const lastCheck = new Date(stats.lastCheckTime);
      const lastCheckStr = lastCheck.toLocaleString('tr-TR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      message += `🕐 *Son Kontrol:* ${lastCheckStr}\n\n`;
    }
    
    message += `🤖 Bot sağlıklı çalışıyor!`;
    
    // Markdown ile gönder
    try {
      await bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
      console.log(`[${new Date().toISOString()}] Günlük istatistikler Telegram'a gönderildi`);
      return true;
    } catch (markdownError) {
      // Markdown hatası varsa HTML ile dene
      if (markdownError.message.includes('parse entities')) {
        message = message.replace(/\*/g, '<b>').replace(/\n/g, '\n');
        // Basit markdown to HTML conversion
        message = message.replace(/\*([^*]+)\*/g, '<b>$1</b>');
        await bot.sendMessage(chatId, message, { parse_mode: 'HTML' });
        console.log(`[${new Date().toISOString()}] Günlük istatistikler Telegram'a gönderildi (HTML mode)`);
        return true;
      }
      throw markdownError;
    }
  } catch (error) {
    console.error(`[${new Date().toISOString()}] HATA: Günlük istatistikler gönderilemedi:`, error.message);
    return false;
  }
}

