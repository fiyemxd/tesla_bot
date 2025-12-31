import { chromium } from 'playwright';

/**
 * Tesla Model 3 sayfası için checker mantığını test eder
 */
async function testCheckerWithTestHTML() {
  const TEST_URL = process.env.TESLA_ORDER_URL || `https://www.tesla.com/model3/design#overview`;
  const TIMEOUT = 30000;
  
  let browser = null;
  let context = null;
  let page = null;
  
  try {
    // Sayfa tipini belirle
    const pageType = TEST_URL.includes('model3') ? 'Model 3' : 
                     TEST_URL.includes('modely') ? 'Model Y' : 
                     TEST_URL.includes('models') ? 'Model S' : 
                     TEST_URL.includes('modelx') ? 'Model X' : 'Tesla';
    
    console.log('====================================');
    console.log(`🧪 Checker Test - ${pageType} Sayfası`);
    console.log('====================================');
    console.log(`[${new Date().toISOString()}] Test URL: ${TEST_URL}`);
    
    // Playwright browser başlat - daha gerçekçi ayarlar
    // Bulutta çalışırken headless: true olmalı (X server yok)
    const isHeadless = process.env.HEADLESS !== 'false'; // Varsayılan: true
    console.log(`[${new Date().toISOString()}] Headless mod: ${isHeadless ? '✅ Açık (bulut için uygun)' : '❌ Kapalı (lokal test için)'}`);
    
    browser = await chromium.launch({
      headless: isHeadless, // Bulutta true, lokal test için false olabilir
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-blink-features=AutomationControlled', // Bot tespitini azalt
        '--disable-dev-shm-usage',
        '--disable-web-security',
        '--disable-features=IsolateOrigins,site-per-process'
      ]
    });
    
    // Gerçekçi tarayıcı profili oluştur
    context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      locale: 'tr-TR',
      timezoneId: 'Europe/Istanbul',
      permissions: [],
      extraHTTPHeaders: {
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
        'Accept-Language': 'tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7',
        'Accept-Encoding': 'gzip, deflate, br',
        'DNT': '1',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Sec-Fetch-User': '?1',
        'Cache-Control': 'max-age=0'
      }
    });
    
    // Bot tespitini engellemek için webdriver property'sini gizle
    await context.addInitScript(() => {
      Object.defineProperty(navigator, 'webdriver', {
        get: () => false,
      });
      
      // Chrome runtime'ı ekle
      window.chrome = {
        runtime: {}
      };
      
      // Permissions API'yi mock'la
      const originalQuery = window.navigator.permissions.query;
      window.navigator.permissions.query = (parameters) => (
        parameters.name === 'notifications' ?
          Promise.resolve({ state: Notification.permission }) :
          originalQuery(parameters)
      );
      
      // Plugins ekle
      Object.defineProperty(navigator, 'plugins', {
        get: () => [1, 2, 3, 4, 5],
      });
      
      // Languages ekle
      Object.defineProperty(navigator, 'languages', {
        get: () => ['tr-TR', 'tr', 'en-US', 'en'],
      });
    });
    
    page = await context.newPage();
    
    // Tesla sayfasını yükle - daha yavaş ve gerçekçi
    console.log(`[${new Date().toISOString()}] Test sayfası yükleniyor...`);
    
    // Önce ana sayfaya git (bot tespitini azaltmak için)
    try {
      await page.goto('https://www.tesla.com', {
        waitUntil: 'domcontentloaded',
        timeout: 15000
      });
      await page.waitForTimeout(2000); // İnsan gibi bekle
    } catch (err) {
      console.log(`[${new Date().toISOString()}] Ana sayfa yüklenemedi, devam ediliyor...`);
    }
    
    // Şimdi Model 3 sayfasına git
    await page.goto(TEST_URL, {
      waitUntil: 'domcontentloaded',
      timeout: TIMEOUT
    });
    
    // Sayfanın tam yüklenmesini bekle
    await page.waitForTimeout(3000);
    
    // React uygulamasının render edilmesini bekle
    try {
      await page.waitForSelector('body', { timeout: 10000 });
      // React'in render etmesi için ek bekleme
      await page.waitForTimeout(5000);
    } catch (err) {
      console.log(`[${new Date().toISOString()}] UYARI: Body element bulunamadı, devam ediliyor...`);
      await page.waitForTimeout(5000);
    }
    
    console.log(`\n[${new Date().toISOString()}] Test başlatılıyor...\n`);
    
    // Sayfa içeriğini debug için göster
    const pageTitle = await page.title();
    const pageContent = await page.textContent('body').catch(() => '');
    const pageURL = page.url();
    console.log(`[${new Date().toISOString()}] Sayfa başlığı: ${pageTitle}`);
    console.log(`[${new Date().toISOString()}] Sayfa URL'i: ${pageURL}`);
    
    // Access Denied kontrolü
    const isAccessDenied = pageTitle.toLowerCase().includes('access denied') || 
                          pageContent.toLowerCase().includes('access denied') ||
                          pageContent.toLowerCase().includes("you don't have permission") ||
                          pageContent.toLowerCase().includes('reference #') ||
                          pageURL.includes('errors.edgesuite.net');
    
    if (isAccessDenied) {
      console.error('\n' + '='.repeat(60));
      console.error('❌ ACCESS DENIED TESPİT EDİLDİ');
      console.error('='.repeat(60));
      console.error(`[${new Date().toISOString()}] Test URL: ${TEST_URL}`);
      console.error(`[${new Date().toISOString()}] Sayfa Başlığı: ${pageTitle}`);
      console.error(`[${new Date().toISOString()}] Sayfa URL: ${pageURL}`);
      console.error(`[${new Date().toISOString()}] Durum: Bot tespit edildi - Tesla'nın bot koruması aktif`);
      console.error('\n📋 Detaylar:');
      console.error('  • Tesla sayfası otomatik tarayıcıları engelliyor');
      console.error('  • Playwright/Chromium bot olarak algılandı');
      console.error('  • Sayfa içeriği: "Access Denied" hatası');
      console.error('\n💡 Çözüm Önerileri:');
      console.error('  1. Farklı bir IP adresi/konum kullanın (VPN/Proxy)');
      console.error('  2. Daha fazla bekleme süreleri ekleyin');
      console.error('  3. Rotating proxy servisi kullanın');
      console.error('  4. Manuel olarak tarayıcıda test edin');
      console.error('  5. Sunucuda farklı bir IP ile test edin');
      console.error('\n📊 Test Sonucu:');
      console.error('  ❌ ACCESS DENIED - Bot koruması aktif');
      console.error('  ⚠️  Gerçek sayfa içeriği kontrol edilemedi');
      console.error('='.repeat(60) + '\n');
      return false;
    }
    
    // Tüm butonları bul ve listele
    const allButtons = await page.locator('button, a[role="button"], a.button').all();
    console.log(`[${new Date().toISOString()}] Toplam buton sayısı: ${allButtons.length}`);
    
    if (allButtons.length > 0) {
      console.log(`[${new Date().toISOString()}] İlk 10 butonun metinleri:`);
      for (let i = 0; i < Math.min(10, allButtons.length); i++) {
        try {
          const text = await allButtons[i].textContent();
          const isVisible = await allButtons[i].isVisible().catch(() => false);
          console.log(`  ${i + 1}. "${text?.trim() || '(boş)'}" - Görünür: ${isVisible}`);
        } catch (err) {
          console.log(`  ${i + 1}. (okunamadı)`);
        }
      }
    }
    
    // Strateji 1: "Order" veya "Reserve" butonunu kontrol et (İngilizce + Türkçe)
    const orderButtonSelectors = [
      // İngilizce
      'button:has-text("Order")',
      'button:has-text("Reserve")',
      'button:has-text("Custom Order")',
      'button:has-text("Order Now")',
      'a:has-text("Order")',
      'a:has-text("Reserve")',
      'a:has-text("Custom Order")',
      'a:has-text("Order Now")',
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
      'button[class*="tds-btn"]',
      'a[class*="tds-btn"]',
      '[class*="order-button"]',
      '[class*="reserve-button"]',
      '[id*="order"]',
      '[id*="reserve"]',
      // Model 3 için özel selector'lar
      'button:has-text("Continue")',
      'a:has-text("Continue")',
      '[data-testid="order-button"]',
      '[data-testid="reserve-button"]'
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
    // pageContent zaten yukarıda tanımlı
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
    console.error(`[${new Date().toISOString()}] Stack trace:`, error.stack);
    return false;
  } finally {
    // Kaynakları temizle
    if (page) {
      try {
        await page.close();
      } catch (closeError) {
        // Page kapatma hatası önemsiz
      }
    }
    if (context) {
      try {
        await context.close();
      } catch (closeError) {
        // Context kapatma hatası önemsiz
      }
    }
    if (browser) {
      try {
        await browser.close();
      } catch (closeError) {
        // Browser kapatma hatası önemsiz
      }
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

