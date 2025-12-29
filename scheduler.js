import cron from 'node-cron';
import { checkTeslaAvailability } from './checker.js';
import { loadState, saveState, hasStateChanged } from './stateStore.js';
import { sendNotification, sendHealthCheckNotification, sendDailyStats } from './notifier.js';

let isRunning = false;
let stats = {
  totalChecks: 0,
  successfulChecks: 0,
  failedChecks: 0,
  notificationsSent: 0,
  lastCheckTime: null,
  lastCheckDuration: null,
  startTime: new Date().toISOString(),
  totalCheckDuration: 0 // Ortalama hesaplama için toplam süre
};

/**
 * Tek bir kontrol döngüsünü çalıştırır
 */
/**
 * Health check ve istatistikleri yazdırır
 */
export function logHealthCheck() {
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
  
  // Kontrol timeout'u (5 dakika - retry'ler dahil)
  const CHECK_TIMEOUT = 5 * 60 * 1000; // 5 dakika
  let checkTimeoutId = null;
  
  try {
    console.log(`[${new Date().toISOString()}] Kontrol başlatılıyor...`);
    
    // Timeout kontrolü - eğer kontrol çok uzun sürerse iptal et
    const checkPromise = (async () => {
      // Mevcut durumu yükle
      const oldState = await loadState();
      
      // Tesla sayfasını kontrol et
      const isAvailable = await checkTeslaAvailability();
      return { oldState, isAvailable };
    })();
    
    const timeoutPromise = new Promise((_, reject) => {
      checkTimeoutId = setTimeout(() => {
        reject(new Error('Kontrol timeout: 5 dakika içinde tamamlanamadı'));
      }, CHECK_TIMEOUT);
    });
    
    let oldState, isAvailable;
    try {
      const result = await Promise.race([checkPromise, timeoutPromise]);
      oldState = result.oldState;
      isAvailable = result.isAvailable;
    } finally {
      // Timeout'u temizle
      if (checkTimeoutId) {
        clearTimeout(checkTimeoutId);
        checkTimeoutId = null;
      }
    }
    
    // Durum değişikliğini kontrol et
    const stateChanged = hasStateChanged(isAvailable, oldState.available);
    
    // Durumu kaydet
    await saveState(isAvailable);
    
    // İstatistikleri güncelle
    const checkDuration = Date.now() - checkStartTime;
    stats.successfulChecks++;
    stats.lastCheckTime = new Date().toISOString();
    stats.lastCheckDuration = checkDuration;
    stats.totalCheckDuration += checkDuration; // Ortalama hesaplama için toplam süreyi güncelle
    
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
    // Timeout'u temizle
    if (checkTimeoutId) {
      clearTimeout(checkTimeoutId);
      checkTimeoutId = null;
    }
    
    stats.failedChecks++;
    stats.lastCheckTime = new Date().toISOString();
    const errorMessage = error.message || 'Bilinmeyen hata';
    console.error(`[${new Date().toISOString()}] HATA: Kontrol sırasında hata oluştu:`, errorMessage);
    
    // Eğer timeout hatası varsa, daha fazla bilgi ver
    if (errorMessage.includes('timeout') || errorMessage.includes('Timeout')) {
      console.error(`[${new Date().toISOString()}] UYARI: Kontrol timeout oldu. Bir sonraki kontrol zamanında tekrar denenecek.`);
    }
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
  
  // Her gün saat 20:00'de health check logla ve Telegram'a gönder (günlük istatistikler dahil)
  const heartbeatTime = process.env.HEARTBEAT_TIME || '20:00';
  const [heartbeatHour, heartbeatMinute] = heartbeatTime.split(':');
  cron.schedule(`${heartbeatMinute} ${heartbeatHour} * * *`, async () => {
    try {
      logHealthCheck();
      // Eğer HEARTBEAT_TELEGRAM=true ise, Telegram'a günlük istatistikleri gönder
      if (process.env.HEARTBEAT_TELEGRAM === 'true') {
        console.log(`[${new Date().toISOString()}] 📊 Günlük istatistik bildirimi Telegram'a gönderiliyor...`);
        await sendDailyStats(stats);
      } else {
        console.log(`[${new Date().toISOString()}] 💡 Günlük bildirim gönderilmedi (HEARTBEAT_TELEGRAM=false). Aktif etmek için .env dosyasına HEARTBEAT_TELEGRAM=true ekleyin.`);
      }
    } catch (error) {
      console.error(`[${new Date().toISOString()}] HATA: Günlük bildirim gönderilirken hata oluştu:`, error.message);
    }
  });
  
  console.log(`[${new Date().toISOString()}] Zamanlayıcı aktif. Bot çalışıyor...`);
  console.log(`[${new Date().toISOString()}] Health check her gün ${heartbeatTime} saatinde loglanacak.`);
  if (process.env.HEARTBEAT_TELEGRAM === 'true') {
    console.log(`[${new Date().toISOString()}] 💓 Heartbeat & Günlük istatistik bildirimleri Telegram'a gönderilecek (her gün ${heartbeatTime}).`);
  } else {
    console.log(`[${new Date().toISOString()}] 💓 Heartbeat bildirimleri sadece console'a yazılacak (Telegram için HEARTBEAT_TELEGRAM=true ayarlayın).`);
  }
}

/**
 * Zamanlayıcıyı durdurur (şimdilik kullanılmıyor ama gelecekte gerekebilir)
 */
export function stopScheduler() {
  console.log(`[${new Date().toISOString()}] Zamanlayıcı durduruluyor...`);
  // node-cron'un stop metodu yok, bu yüzden process.exit kullanılabilir
}

