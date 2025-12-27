import cron from 'node-cron';
import { checkTeslaAvailability } from './checker.js';
import { loadState, saveState, hasStateChanged } from './stateStore.js';
import { sendNotification, sendDailyStats } from './notifier.js';

let isRunning = false;
let stats = {
  totalChecks: 0,
  successfulChecks: 0,
  failedChecks: 0,
  notificationsSent: 0,
  lastCheckTime: null,
  lastCheckDuration: null,
  startTime: new Date().toISOString()
};

/**
 * Tek bir kontrol döngüsünü çalıştırır
 */
/**
 * Health check ve istatistikleri yazdırır
 */
function logHealthCheck() {
  const uptime = Math.floor((new Date() - new Date(stats.startTime)) / 1000 / 60); // dakika
  const successRate = stats.totalChecks > 0 
    ? ((stats.successfulChecks / stats.totalChecks) * 100).toFixed(2) 
    : 0;
  
  console.log('\n====================================');
  console.log('📊 HEALTH CHECK & İSTATİSTİKLER');
  console.log('====================================');
  console.log(`Uptime: ${uptime} dakika`);
  console.log(`Toplam Kontrol: ${stats.totalChecks}`);
  console.log(`Başarılı: ${stats.successfulChecks} (${successRate}%)`);
  console.log(`Başarısız: ${stats.failedChecks}`);
  console.log(`Gönderilen Bildirim: ${stats.notificationsSent}`);
  console.log(`Son Kontrol: ${stats.lastCheckTime || 'Henüz yapılmadı'}`);
  if (stats.lastCheckDuration !== null) {
    console.log(`Son Kontrol Süresi: ${stats.lastCheckDuration}ms`);
  }
  console.log('====================================\n');
}

/**
 * Tek bir kontrol döngüsünü çalıştırır
 */
async function runCheck() {
  // Eğer önceki kontrol hala çalışıyorsa, yeni kontrol başlatma
  if (isRunning) {
    console.log(`[${new Date().toISOString()}] Önceki kontrol hala çalışıyor, atlanıyor...`);
    return;
  }
  
  isRunning = true;
  const checkStartTime = Date.now();
  stats.totalChecks++;
  
  try {
    console.log(`[${new Date().toISOString()}] Kontrol başlatılıyor...`);
    
    // Mevcut durumu yükle
    const oldState = await loadState();
    
    // Tesla sayfasını kontrol et
    const isAvailable = await checkTeslaAvailability();
    
    // Durum değişikliğini kontrol et
    const stateChanged = hasStateChanged(isAvailable, oldState.available);
    
    // Durumu kaydet
    await saveState(isAvailable);
    
    // İstatistikleri güncelle
    const checkDuration = Date.now() - checkStartTime;
    stats.successfulChecks++;
    stats.lastCheckTime = new Date().toISOString();
    stats.lastCheckDuration = checkDuration;
    
    // Eğer UNAVAILABLE → AVAILABLE geçişi varsa bildirim gönder
    if (stateChanged) {
      console.log(`[${new Date().toISOString()}] ⚠️ DURUM DEĞİŞİKLİĞİ TESPİT EDİLDİ! UNAVAILABLE → AVAILABLE`);
      const notificationSent = await sendNotification(isAvailable);
      if (notificationSent) {
        stats.notificationsSent++;
      }
    } else {
      console.log(`[${new Date().toISOString()}] Durum değişmedi. Mevcut durum: ${isAvailable ? 'AVAILABLE' : 'UNAVAILABLE'}`);
    }
    
    // Her 10 kontrolde bir health check logla
    if (stats.totalChecks % 10 === 0) {
      logHealthCheck();
    }
    
  } catch (error) {
    stats.failedChecks++;
    stats.lastCheckTime = new Date().toISOString();
    console.error(`[${new Date().toISOString()}] HATA: Kontrol sırasında hata oluştu:`, error.message);
  } finally {
    isRunning = false;
  }
}

/**
 * Günlük istatistikleri Telegram'a gönderir
 */
async function sendDailyStatsNotification() {
  try {
    const currentStats = { ...stats };
    await sendDailyStats(currentStats);
    
    // Günlük istatistikleri gönderdikten sonra günlük sayaçları sıfırla (opsiyonel)
    // Eğer sadece toplam istatistikleri tutmak istiyorsanız bu kısmı yorum satırı yapın
    // stats.totalChecks = 0;
    // stats.successfulChecks = 0;
    // stats.failedChecks = 0;
    // stats.notificationsSent = 0;
  } catch (error) {
    console.error(`[${new Date().toISOString()}] HATA: Günlük istatistikler gönderilemedi:`, error.message);
  }
}

/**
 * Health check istatistiklerini döndürür
 */
export function getHealthStats() {
  return { ...stats };
}

/**
 * Zamanlayıcıyı başlatır
 * @param {string} cronExpression - Cron ifadesi (varsayılan: her 5 dakikada bir)
 */
export function startScheduler(cronExpression = '*/5 * * * *') {
  console.log(`[${new Date().toISOString()}] Zamanlayıcı başlatılıyor...`);
  console.log(`[${new Date().toISOString()}] Cron ifadesi: ${cronExpression}`);
  console.log(`[${new Date().toISOString()}] Retry ayarları: Max ${process.env.MAX_RETRIES || 3} deneme, ${process.env.RETRY_DELAY || 5000}ms bekleme`);
  
  // İlk kontrolü hemen çalıştır
  runCheck();
  
  // Zamanlayıcıyı ayarla
  cron.schedule(cronExpression, () => {
    runCheck();
  });
  
  // Her 1 saatte bir health check logla
  cron.schedule('0 * * * *', () => {
    logHealthCheck();
  });
  
  // Gün sonunda (23:59) istatistikleri Telegram'a gönder
  const dailyStatsTime = process.env.DAILY_STATS_TIME || '23:59';
  const [hour, minute] = dailyStatsTime.split(':');
  cron.schedule(`${minute} ${hour} * * *`, () => {
    console.log(`[${new Date().toISOString()}] 📊 Günlük istatistikler hazırlanıyor...`);
    sendDailyStatsNotification();
  });
  
  console.log(`[${new Date().toISOString()}] Zamanlayıcı aktif. Bot çalışıyor...`);
  console.log(`[${new Date().toISOString()}] Health check her saat başı loglanacak.`);
  console.log(`[${new Date().toISOString()}] Günlük istatistikler ${dailyStatsTime} saatinde Telegram'a gönderilecek.`);
}

/**
 * Zamanlayıcıyı durdurur (şimdilik kullanılmıyor ama gelecekte gerekebilir)
 */
export function stopScheduler() {
  console.log(`[${new Date().toISOString()}] Zamanlayıcı durduruluyor...`);
  // node-cron'un stop metodu yok, bu yüzden process.exit kullanılabilir
}

