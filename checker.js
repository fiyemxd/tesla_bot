import { chromium } from 'playwright';
import dotenv from 'dotenv';

// Environment variables'ı yükle
dotenv.config();

// Retry ayarları
const MAX_RETRIES = parseInt(process.env.MAX_RETRIES || '3', 10);
const RETRY_DELAY = parseInt(process.env.RETRY_DELAY || '5000', 10); // 5 saniye

/**
 * Belirli bir süre bekler
 * @param {number} ms - Beklenecek milisaniye
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Tesla sipariş sayfasını kontrol eder (retry mekanizması ile)
 * @param {number} retryCount - Mevcut deneme sayısı
 * @returns {Promise<boolean>} true = AVAILABLE, false = UNAVAILABLE
 */
async function checkTeslaAvailabilityInternal(retryCount = 0) {
  const TESLA_ORDER_URL = process.env.TESLA_ORDER_URL || 'https://www.tesla.com/tr_tr/modely/design';
  const TIMEOUT = 30000; // 30 saniye timeout
  
  let browser = null;
  let context = null;
  let page = null;
  
  try {
    // Playwright browser başlat (timeout ile) - Bot tespitini engellemek için ayarlar
    const BROWSER_LAUNCH_TIMEOUT = 30000; // 30 saniye
    browser = await Promise.race([
      chromium.launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-blink-features=AutomationControlled', // Bot tespitini azalt
          '--disable-dev-shm-usage',
          '--disable-web-security',
          '--disable-features=IsolateOrigins,site-per-process'
        ]
      }),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Browser launch timeout')), BROWSER_LAUNCH_TIMEOUT)
      )
    ]);
    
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
    
    // Sayfayı yükle
    console.log(`[${new Date().toISOString()}] Tesla sayfası kontrol ediliyor: ${TESLA_ORDER_URL}`);
    await page.goto(TESLA_ORDER_URL, { 
      waitUntil: 'domcontentloaded',
      timeout: TIMEOUT 
    });
    
    // Sayfanın yüklenmesini bekle
    await page.waitForTimeout(3000);
    
    // Access Denied kontrolü
    const pageTitle = await page.title();
    const pageContent = await page.textContent('body').catch(() => '');
    
    if (pageTitle.toLowerCase().includes('access denied') || 
        pageContent.toLowerCase().includes('access denied') ||
        pageContent.toLowerCase().includes("you don't have permission")) {
      console.error(`[${new Date().toISOString()}] HATA: Tesla sayfası 'Access Denied' hatası verdi. Bot tespit edildi.`);
      throw new Error('Access Denied: Tesla bot koruması tarafından engellendi. Lütfen daha sonra tekrar deneyin veya farklı bir IP/konum kullanın.');
    }
    
    // React uygulamasının render edilmesini bekle
    // coin-order class'ı sayfanın sipariş sayfası olduğunu gösterir
    try {
      await page.waitForSelector('body', { timeout: 10000 });
      // React'in render etmesi için ek bekleme
      await page.waitForTimeout(5000);
    } catch (err) {
      console.log(`[${new Date().toISOString()}] UYARI: Body element bulunamadı, devam ediliyor...`);
      await page.waitForTimeout(5000);
    }
    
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
            console.log(`[${new Date().toISOString()}] Sipariş butonu bulundu ve aktif: ${selector}`);
            break;
          }
        }
      } catch (err) {
        // Selector bulunamadı, devam et
        continue;
      }
    }
    
    // Strateji 2: "Unavailable" veya "Sold out" metinlerini kontrol et (İngilizce + Türkçe)
    const unavailableTexts = [
      // İngilizce
      'unavailable',
      'sold out',
      'currently unavailable',
      'not available',
      'out of stock',
      'temporarily unavailable',
      // Türkçe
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
    
    for (const text of unavailableTexts) {
      if (pageContentLower.includes(text)) {
        // Ancak bu metin bir buton içinde değilse ve genel sayfa içeriğindeyse
        // Daha spesifik kontrol yapalım
        try {
          const unavailableElements = await page.locator(`text=${text}`).count();
          if (unavailableElements > 0) {
            // Buton içinde değilse, unavailable olarak işaretle
            const inButton = await page.locator(`button:has-text("${text}"), a:has-text("${text}")`).count();
            if (inButton === 0) {
              unavailableTextFound = true;
              console.log(`[${new Date().toISOString()}] Unavailable metni bulundu: ${text}`);
              break;
            }
          }
        } catch (err) {
          continue;
        }
      }
    }
    
    // Strateji 3: Disabled buton kontrolü (İngilizce + Türkçe)
    let disabledButtonFound = false;
    try {
      const disabledButtons = await page.locator('button:disabled, a[aria-disabled="true"]').count();
      if (disabledButtons > 0) {
        // Disabled butonlar varsa, bunların sipariş butonu olup olmadığını kontrol et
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
          console.log(`[${new Date().toISOString()}] Disabled sipariş butonu bulundu`);
        }
      }
    } catch (err) {
      // Hata durumunda devam et
    }
    
    // Strateji 4: Tesla'nın özel class/id yapılarını kontrol et
    // Örneğin: "unavailable" class'ı veya "sold-out" class'ı
    let unavailableClassFound = false;
    try {
      const unavailableClasses = [
        '[class*="unavailable"]',
        '[class*="sold-out"]',
        '[class*="out-of-stock"]',
        '[class*="not-available"]',
        '[id*="unavailable"]',
        '[id*="sold-out"]'
      ];
      
      for (const selector of unavailableClasses) {
        const count = await page.locator(selector).count();
        if (count > 0) {
          // Ancak bu element görünür ve sipariş ile ilgili bir alanda ise
          const isVisible = await page.locator(selector).first().isVisible().catch(() => false);
          if (isVisible) {
            unavailableClassFound = true;
            console.log(`[${new Date().toISOString()}] Unavailable class/id bulundu: ${selector}`);
            break;
          }
        }
      }
    } catch (err) {
      // Hata durumunda devam et
    }
    
    // Strateji 5: coin-order sayfası kontrolü
    // Body'de coin-order class'ı varsa ve buton bulunamadıysa, unavailable olabilir
    let coinOrderPageDetected = false;
    try {
      const bodyClass = await page.locator('body.coin-order').count();
      if (bodyClass > 0) {
        coinOrderPageDetected = true;
        console.log(`[${new Date().toISOString()}] coin-order sayfası tespit edildi`);
      }
    } catch (err) {
      // Hata durumunda devam et
    }
    
    // Sonuç değerlendirmesi
    let isAvailable = false;
    
    // Eğer coin-order sayfasındaysak ve aktif sipariş butonu bulunduysa, AVAILABLE
    if (coinOrderPageDetected && orderButtonFound && orderButtonEnabled && !unavailableTextFound && !disabledButtonFound && !unavailableClassFound) {
      isAvailable = true;
    } else if (orderButtonFound && orderButtonEnabled && !unavailableTextFound && !disabledButtonFound && !unavailableClassFound) {
      isAvailable = true;
    } else if (unavailableTextFound || disabledButtonFound || unavailableClassFound) {
      isAvailable = false;
    } else if (orderButtonFound && !orderButtonEnabled) {
      isAvailable = false;
    } else if (coinOrderPageDetected && !orderButtonFound) {
      // coin-order sayfasındayız ama buton bulunamadı, muhtemelen unavailable
      console.log(`[${new Date().toISOString()}] UYARI: coin-order sayfası tespit edildi ancak sipariş butonu bulunamadı. Varsayılan: UNAVAILABLE`);
      isAvailable = false;
    } else {
      // Hiçbir şey bulunamadıysa, varsayılan olarak unavailable kabul et
      // (güvenli tarafta kalmak için)
      console.log(`[${new Date().toISOString()}] UYARI: Sipariş butonu veya unavailable metni bulunamadı. Varsayılan: UNAVAILABLE`);
      isAvailable = false;
    }
    
    const status = isAvailable ? 'AVAILABLE' : 'UNAVAILABLE';
    console.log(`[${new Date().toISOString()}] Kontrol tamamlandı. Durum: ${status}`);
    
    // Başarılı durumda da kaynakları temizle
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
    
    return isAvailable;
    
  } catch (error) {
    // Hata durumunda tüm kaynakları temizle
    // Önce page, sonra context, sonra browser kapatılmalı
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
    
    // Retry yapılabilir hatalar (browser launch timeout retry edilmez)
    const isBrowserLaunchTimeout = error.message.includes('Browser launch timeout');
    const isRetryableError = !isBrowserLaunchTimeout && (
      error.message.includes('net::') ||
      error.message.includes('Navigation timeout') ||
      error.message.includes('ECONNREFUSED') ||
      error.message.includes('ETIMEDOUT') ||
      error.message.includes('ENOTFOUND') ||
      error.name === 'TimeoutError' ||
      (error.message.includes('timeout') && !error.message.includes('Browser launch'))
    );
    
    if (isRetryableError && retryCount < MAX_RETRIES) {
      const nextRetry = retryCount + 1;
      console.warn(`[${new Date().toISOString()}] UYARI: Network hatası (${error.message}). ${nextRetry}/${MAX_RETRIES} deneme yapılıyor...`);
      await sleep(RETRY_DELAY);
      return checkTeslaAvailabilityInternal(nextRetry);
    }
    
    // Retry yapılamazsa veya max retry'a ulaşıldıysa
    console.error(`[${new Date().toISOString()}] HATA: Tesla sayfası kontrol edilirken hata oluştu:`, error.message);
    if (retryCount >= MAX_RETRIES) {
      console.error(`[${new Date().toISOString()}] HATA: Maksimum deneme sayısına (${MAX_RETRIES}) ulaşıldı.`);
    }
    
    // Hata durumunda güvenli tarafta kalmak için false döndür
    return false;
  }
}

/**
 * Tesla sipariş sayfasını kontrol eder ve sipariş durumunu döndürür
 * @returns {Promise<boolean>} true = AVAILABLE, false = UNAVAILABLE
 */
export async function checkTeslaAvailability() {
  return checkTeslaAvailabilityInternal(0);
}

// Eğer doğrudan çalıştırılıyorsa (npm run check)
if (process.argv[1]?.endsWith('checker.js')) {
  checkTeslaAvailability()
    .then(isAvailable => {
      console.log(`\n[${new Date().toISOString()}] Sonuç: ${isAvailable ? 'AVAILABLE ✅' : 'UNAVAILABLE ❌'}`);
      process.exit(0);
    })
    .catch(error => {
      console.error(`[${new Date().toISOString()}] HATA:`, error);
      process.exit(1);
    });
}

