import { chromium } from 'playwright';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * test.html dosyasını kullanarak checker mantığını test eder
 */
async function testCheckerWithTestHTML() {
  const TEST_HTML_PATH = join(__dirname, 'test.html');
  
  // test.html dosyasının varlığını kontrol et
  if (!existsSync(TEST_HTML_PATH)) {
    console.error(`[${new Date().toISOString()}] HATA: test.html dosyası bulunamadı: ${TEST_HTML_PATH}`);
    process.exit(1);
  }
  
  const TEST_HTML_URL = `file://${TEST_HTML_PATH.replace(/\\/g, '/')}`;
  const TIMEOUT = 30000;
  
  let browser = null;
  
  try {
    console.log('====================================');
    console.log('🧪 Checker Test - test.html');
    console.log('====================================');
    console.log(`[${new Date().toISOString()}] Test HTML dosyası: ${TEST_HTML_URL}`);
    
    // Playwright browser başlat
    browser = await chromium.launch({
      headless: false, // Test için görünür mod
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const context = await browser.newContext({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    });
    
    const page = await context.newPage();
    
    // Test HTML dosyasını yükle
    console.log(`[${new Date().toISOString()}] Test sayfası yükleniyor...`);
    await page.goto(TEST_HTML_URL, {
      waitUntil: 'domcontentloaded',
      timeout: TIMEOUT
    });
    
    // Sayfanın yüklenmesini bekle
    await page.waitForTimeout(2000);
    
    console.log(`\n[${new Date().toISOString()}] Test başlatılıyor...\n`);
    
    // Strateji 1: "Order" veya "Reserve" butonunu kontrol et (İngilizce + Türkçe)
    const orderButtonSelectors = [
      // İngilizce
      'button:has-text("Order")',
      'button:has-text("Reserve")',
      'a:has-text("Order")',
      'a:has-text("Reserve")',
      // Türkçe - HTML'de bulunan metinler
      'button:has-text("İnceleyin & Sipariş Verin")',
      'button:has-text("Sipariş Ver")',
      'button:has-text("Sipariş")',
      'button:has-text("Rezervasyon Yap")',
      'button:has-text("Rezervasyon")',
      'a:has-text("İnceleyin & Sipariş Verin")',
      'a:has-text("Sipariş Ver")',
      'a:has-text("Sipariş")',
      'a:has-text("Rezervasyon Yap")',
      'a:has-text("Rezervasyon")',
      // Data attributes ve aria labels
      '[data-testid*="order"]',
      '[data-testid*="reserve"]',
      '[data-testid*="siparis"]',
      '[data-testid*="rezervasyon"]',
      'button[aria-label*="Order"]',
      'button[aria-label*="Reserve"]',
      'button[aria-label*="Sipariş"]',
      'button[aria-label*="Rezervasyon"]',
      // Genel buton class/id patterns (Tesla'nın yaygın kullandığı)
      'button.tds-btn--primary',
      'a.tds-btn--primary',
      '[class*="order-button"]',
      '[class*="reserve-button"]',
      '[id*="order"]',
      '[id*="reserve"]'
    ];
    
    let orderButtonFound = false;
    let orderButtonEnabled = false;
    let foundSelector = null;
    
    console.log(`[${new Date().toISOString()}] Buton selectors kontrol ediliyor...`);
    for (const selector of orderButtonSelectors) {
      try {
        const button = await page.locator(selector).first();
        const count = await button.count();
        
        if (count > 0) {
          orderButtonFound = true;
          const isVisible = await button.isVisible({ timeout: 2000 }).catch(() => false);
          const isEnabled = await button.isEnabled().catch(() => false);
          
          console.log(`  ✓ Selector bulundu: ${selector}`);
          console.log(`    - Görünür: ${isVisible}`);
          console.log(`    - Aktif: ${isEnabled}`);
          
          if (isVisible && isEnabled) {
            orderButtonEnabled = true;
            foundSelector = selector;
            console.log(`  ✅ Sipariş butonu bulundu ve aktif: ${selector}`);
            break;
          }
        }
      } catch (err) {
        // Selector bulunamadı, devam et
        continue;
      }
    }
    
    if (!orderButtonFound) {
      console.log(`  ❌ Hiçbir buton selector'ü bulunamadı`);
    }
    
    // Strateji 2: "Unavailable" veya "Sold out" metinlerini kontrol et
    const unavailableTexts = [
      'unavailable',
      'sold out',
      'currently unavailable',
      'not available',
      'out of stock',
      'temporarily unavailable',
      'müsait değil',
      'stokta yok',
      'şu anda müsait değil',
      'mevcut değil',
      'tükendi',
      'stokta bulunmuyor',
      'geçici olarak müsait değil'
    ];
    
    let unavailableTextFound = false;
    const pageContent = await page.textContent('body').catch(() => '');
    const pageContentLower = pageContent.toLowerCase();
    
    console.log(`\n[${new Date().toISOString()}] Unavailable metinleri kontrol ediliyor...`);
    for (const text of unavailableTexts) {
      if (pageContentLower.includes(text)) {
        try {
          const unavailableElements = await page.locator(`text=${text}`).count();
          if (unavailableElements > 0) {
            const inButton = await page.locator(`button:has-text("${text}"), a:has-text("${text}")`).count();
            if (inButton === 0) {
              unavailableTextFound = true;
              console.log(`  ❌ Unavailable metni bulundu: ${text}`);
              break;
            }
          }
        } catch (err) {
          continue;
        }
      }
    }
    
    if (!unavailableTextFound) {
      console.log(`  ✓ Unavailable metni bulunamadı`);
    }
    
    // Strateji 3: Disabled buton kontrolü
    let disabledButtonFound = false;
    console.log(`\n[${new Date().toISOString()}] Disabled butonlar kontrol ediliyor...`);
    try {
      const disabledButtons = await page.locator('button:disabled, a[aria-disabled="true"]').count();
      if (disabledButtons > 0) {
        const disabledOrderButtons = await page.locator(
          'button:disabled:has-text("Order"), ' +
          'button:disabled:has-text("Reserve"), ' +
          'button:disabled:has-text("Sipariş"), ' +
          'button:disabled:has-text("Sipariş Ver"), ' +
          'button:disabled:has-text("Rezervasyon"), ' +
          'button:disabled:has-text("Rezervasyon Yap")'
        ).count();
        if (disabledOrderButtons > 0) {
          disabledButtonFound = true;
          console.log(`  ❌ Disabled sipariş butonu bulundu`);
        }
      }
    } catch (err) {
      // Hata durumunda devam et
    }
    
    if (!disabledButtonFound) {
      console.log(`  ✓ Disabled sipariş butonu bulunamadı`);
    }
    
    // Sonuç değerlendirmesi
    let isAvailable = false;
    
    if (orderButtonFound && orderButtonEnabled && !unavailableTextFound && !disabledButtonFound) {
      isAvailable = true;
    } else if (unavailableTextFound || disabledButtonFound) {
      isAvailable = false;
    } else if (orderButtonFound && !orderButtonEnabled) {
      isAvailable = false;
    } else {
      console.log(`\n[${new Date().toISOString()}] UYARI: Sipariş butonu veya unavailable metni bulunamadı. Varsayılan: UNAVAILABLE`);
      isAvailable = false;
    }
    
    // Test sonuçları
    console.log('\n====================================');
    console.log('📊 TEST SONUÇLARI');
    console.log('====================================');
    console.log(`Buton Bulundu: ${orderButtonFound ? '✅' : '❌'}`);
    console.log(`Buton Aktif: ${orderButtonEnabled ? '✅' : '❌'}`);
    if (foundSelector) {
      console.log(`Bulunan Selector: ${foundSelector}`);
    }
    console.log(`Unavailable Metni: ${unavailableTextFound ? '❌ Bulundu' : '✅ Bulunamadı'}`);
    console.log(`Disabled Buton: ${disabledButtonFound ? '❌ Bulundu' : '✅ Bulunamadı'}`);
    console.log(`\nSONUÇ: ${isAvailable ? '✅ AVAILABLE' : '❌ UNAVAILABLE'}`);
    console.log('====================================\n');
    
    // 3 saniye bekle (görsel kontrol için)
    console.log(`[${new Date().toISOString()}] Tarayıcı 3 saniye açık kalacak (görsel kontrol için)...`);
    await page.waitForTimeout(3000);
    
    return isAvailable;
    
  } catch (error) {
    console.error(`[${new Date().toISOString()}] HATA: Test sırasında hata oluştu:`, error.message);
    return false;
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

// Testi çalıştır
testCheckerWithTestHTML()
  .then(isAvailable => {
    console.log(`\n[${new Date().toISOString()}] Test tamamlandı. Sonuç: ${isAvailable ? 'AVAILABLE ✅' : 'UNAVAILABLE ❌'}`);
    process.exit(isAvailable ? 0 : 1);
  })
  .catch(error => {
    console.error(`[${new Date().toISOString()}] HATA:`, error);
    process.exit(1);
  });

