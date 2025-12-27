import { chromium } from 'playwright';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { existsSync } from 'fs';
import dotenv from 'dotenv';
import { loadState, saveState, hasStateChanged } from './stateStore.js';
import { sendNotification } from './notifier.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Tam akış testi: AVAILABLE durumu tespit edildiğinde Telegram bildirimi gönderilip gönderilmediğini test eder
 */
async function testFullFlow() {
  const TEST_HTML_PATH = join(__dirname, 'test.html');
  
  // test.html dosyasının varlığını kontrol et
  if (!existsSync(TEST_HTML_PATH)) {
    console.error(`[${new Date().toISOString()}] HATA: test.html dosyası bulunamadı: ${TEST_HTML_PATH}`);
    process.exit(1);
  }
  
  // Environment variables kontrolü
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  
  console.log('====================================');
  console.log('🧪 TAM AKIŞ TESTİ');
  console.log('====================================');
  console.log(`[${new Date().toISOString()}] Environment Variables Kontrolü:`);
  console.log(`  - TELEGRAM_BOT_TOKEN: ${token ? '✅ Ayarlandı (' + token.substring(0, 10) + '...)' : '❌ Ayarlanmadı'}`);
  console.log(`  - TELEGRAM_CHAT_ID: ${chatId ? '✅ Ayarlandı (' + chatId + ')' : '❌ Ayarlanmadı'}`);
  
  if (!token || !chatId) {
    console.error(`\n====================================`);
    console.error(`❌ HATA: TELEGRAM_BOT_TOKEN veya TELEGRAM_CHAT_ID eksik.`);
    console.error(`Lütfen .env dosyanızı kontrol edin ve doğru değerleri girdiğinizden emin olun.`);
    console.error(`====================================`);
    process.exit(1);
  }
  
  const TEST_HTML_URL = `file://${TEST_HTML_PATH.replace(/\\/g, '/')}`;
  const TIMEOUT = 30000;
  
  let browser = null;
  
  try {
    console.log(`\n[${new Date().toISOString()}] Test başlatılıyor...\n`);
    
    // ADIM 1: Mevcut durumu kontrol et ve UNAVAILABLE olarak ayarla
    console.log('📋 ADIM 1: Mevcut durum kontrolü ve UNAVAILABLE olarak ayarlama...');
    const currentState = await loadState();
    console.log(`  Mevcut durum: ${currentState.available ? 'AVAILABLE' : 'UNAVAILABLE'}`);
    console.log(`  Son kontrol: ${currentState.lastCheck || 'Hiç kontrol edilmemiş'}`);
    
    // Test için durumu UNAVAILABLE olarak ayarla
    await saveState(false);
    console.log(`  ✅ Durum UNAVAILABLE olarak ayarlandı (test için)`);
    
    // ADIM 2: test.html'i kontrol et (AVAILABLE durumunu simüle et)
    console.log(`\n📋 ADIM 2: test.html kontrol ediliyor (AVAILABLE durumu simülasyonu)...`);
    
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const context = await browser.newContext({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    });
    
    const page = await context.newPage();
    
    await page.goto(TEST_HTML_URL, {
      waitUntil: 'domcontentloaded',
      timeout: TIMEOUT
    });
    
    await page.waitForTimeout(2000);
    
    // Buton kontrolü (checker.js'deki mantık)
    const orderButtonSelectors = [
      'button:has-text("Sipariş Ver")',
      'button:has-text("Sipariş")',
      '[data-testid*="order"]',
      '[id*="order"]'
    ];
    
    let orderButtonFound = false;
    let orderButtonEnabled = false;
    
    for (const selector of orderButtonSelectors) {
      try {
        const button = await page.locator(selector).first();
        const count = await button.count();
        
        if (count > 0) {
          orderButtonFound = true;
          const isVisible = await button.isVisible({ timeout: 2000 }).catch(() => false);
          const isEnabled = await button.isEnabled().catch(() => false);
          
          if (isVisible && isEnabled) {
            orderButtonEnabled = true;
            console.log(`  ✅ Sipariş butonu bulundu ve aktif: ${selector}`);
            break;
          }
        }
      } catch (err) {
        continue;
      }
    }
    
    if (!orderButtonFound || !orderButtonEnabled) {
      console.error(`  ❌ HATA: Sipariş butonu bulunamadı veya aktif değil!`);
      await browser.close();
      process.exit(1);
    }
    
    // AVAILABLE durumu tespit edildi
    const isAvailable = true;
    console.log(`  ✅ AVAILABLE durumu tespit edildi`);
    
    await browser.close();
    
    // ADIM 3: Durum değişikliğini kontrol et
    console.log(`\n📋 ADIM 3: Durum değişikliği kontrolü...`);
    const oldState = await loadState();
    const stateChanged = hasStateChanged(isAvailable, oldState.available);
    console.log(`  Eski durum: ${oldState.available ? 'AVAILABLE' : 'UNAVAILABLE'}`);
    console.log(`  Yeni durum: ${isAvailable ? 'AVAILABLE' : 'UNAVAILABLE'}`);
    console.log(`  Durum değişti mi: ${stateChanged ? '✅ EVET (UNAVAILABLE → AVAILABLE)' : '❌ HAYIR'}`);
    
    if (!stateChanged) {
      console.error(`\n====================================`);
      console.error(`❌ HATA: Durum değişikliği tespit edilmedi!`);
      console.error(`Beklenen: UNAVAILABLE → AVAILABLE`);
      console.error(`Gerçek: ${oldState.available ? 'AVAILABLE' : 'UNAVAILABLE'} → ${isAvailable ? 'AVAILABLE' : 'UNAVAILABLE'}`);
      console.error(`====================================`);
      process.exit(1);
    }
    
    // ADIM 4: Yeni durumu kaydet
    console.log(`\n📋 ADIM 4: Yeni durum kaydediliyor...`);
    await saveState(isAvailable);
    console.log(`  ✅ Durum kaydedildi: ${isAvailable ? 'AVAILABLE' : 'UNAVAILABLE'}`);
    
    // ADIM 5: Telegram bildirimi gönder
    console.log(`\n📋 ADIM 5: Telegram bildirimi gönderiliyor...`);
    console.log(`  Telegram bot token: ${token.substring(0, 10)}...`);
    console.log(`  Chat ID: ${chatId}`);
    
    const notificationSent = await sendNotification(isAvailable);
    
    if (notificationSent) {
      console.log(`  ✅ Telegram bildirimi başarıyla gönderildi!`);
      console.log(`\n====================================`);
      console.log(`✅ TEST BAŞARILI!`);
      console.log(`====================================`);
      console.log(`✅ AVAILABLE durumu tespit edildi`);
      console.log(`✅ Durum değişikliği tespit edildi (UNAVAILABLE → AVAILABLE)`);
      console.log(`✅ Telegram bildirimi gönderildi`);
      console.log(`\n📱 Telegram uygulamanızı kontrol edin!`);
      console.log(`====================================\n`);
    } else {
      console.error(`  ❌ HATA: Telegram bildirimi gönderilemedi!`);
      console.error(`\n====================================`);
      console.error(`❌ TEST BAŞARISIZ!`);
      console.error(`====================================`);
      console.error(`✅ AVAILABLE durumu tespit edildi`);
      console.error(`✅ Durum değişikliği tespit edildi`);
      console.error(`❌ Telegram bildirimi gönderilemedi`);
      console.error(`\nLütfen Telegram bot token ve chat ID'nizi kontrol edin.`);
      console.error(`====================================\n`);
      process.exit(1);
    }
    
    return true;
    
  } catch (error) {
    console.error(`[${new Date().toISOString()}] HATA: Test sırasında hata oluştu:`, error.message);
    console.error(error.stack);
    if (browser) {
      await browser.close();
    }
    process.exit(1);
  }
}

// Testi çalıştır
testFullFlow()
  .then(success => {
    if (success) {
      console.log(`[${new Date().toISOString()}] ✅ Tam akış testi başarıyla tamamlandı!`);
      process.exit(0);
    } else {
      console.error(`[${new Date().toISOString()}] ❌ Test başarısız!`);
      process.exit(1);
    }
  })
  .catch(error => {
    console.error(`[${new Date().toISOString()}] HATA:`, error);
    process.exit(1);
  });

