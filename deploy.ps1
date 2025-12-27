# Tesla Bot Deployment Script (PowerShell)
# Windows için deployment script'i

Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "🚗 Tesla Bot Deployment Script" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

# Hata durumunda dur
$ErrorActionPreference = "Stop"

# 1. Gerekli komutları kontrol et
Write-Host "📋 Gerekli komutlar kontrol ediliyor..." -ForegroundColor Yellow

# Node.js kontrolü
try {
    $nodeVersion = node --version
    Write-Host "✅ Node.js yüklü: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ HATA: Node.js yüklü değil. Lütfen önce yükleyin." -ForegroundColor Red
    exit 1
}

# npm kontrolü
try {
    $npmVersion = npm --version
    Write-Host "✅ npm yüklü: $npmVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ HATA: npm yüklü değil." -ForegroundColor Red
    exit 1
}

# 2. PM2 kontrolü
Write-Host ""
Write-Host "📦 PM2 kontrol ediliyor..." -ForegroundColor Yellow
try {
    $pm2Version = pm2 --version
    Write-Host "✅ PM2 yüklü: v$pm2Version" -ForegroundColor Green
} catch {
    Write-Host "⚠️  PM2 yüklü değil. Yükleniyor..." -ForegroundColor Yellow
    npm install -g pm2
    Write-Host "✅ PM2 yüklendi" -ForegroundColor Green
}

# 3. .env dosyası kontrolü
Write-Host ""
Write-Host "📝 .env dosyası kontrol ediliyor..." -ForegroundColor Yellow
if (-not (Test-Path ".env")) {
    Write-Host "⚠️  .env dosyası bulunamadı." -ForegroundColor Yellow
    if (Test-Path "env.example") {
        Copy-Item "env.example" ".env"
        Write-Host "✅ env.example'dan .env oluşturuldu" -ForegroundColor Green
        Write-Host "⚠️  Lütfen .env dosyasını düzenleyip gerekli değerleri girin!" -ForegroundColor Yellow
        Write-Host "   Özellikle TELEGRAM_BOT_TOKEN ve TELEGRAM_CHAT_ID'yi ayarlayın." -ForegroundColor Yellow
        $continue = Read-Host "Devam etmek için Enter'a basın (Ctrl+C ile iptal edebilirsiniz)"
    } else {
        Write-Host "❌ HATA: env.example dosyası bulunamadı!" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "✅ .env dosyası mevcut" -ForegroundColor Green
}

# 4. Bağımlılıkları yükle
Write-Host ""
Write-Host "📦 Bağımlılıklar yükleniyor..." -ForegroundColor Yellow
npm install
if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Bağımlılıklar yüklendi" -ForegroundColor Green
} else {
    Write-Host "❌ HATA: Bağımlılıklar yüklenemedi!" -ForegroundColor Red
    exit 1
}

# 5. Playwright tarayıcılarını yükle
Write-Host ""
Write-Host "🌐 Playwright tarayıcıları yükleniyor..." -ForegroundColor Yellow
npx playwright install chromium
if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Playwright tarayıcıları yüklendi" -ForegroundColor Green
} else {
    Write-Host "⚠️  UYARI: Playwright tarayıcıları yüklenemedi (devam ediliyor...)" -ForegroundColor Yellow
}

# 6. Test scriptlerini çalıştır (opsiyonel)
Write-Host ""
$runTests = Read-Host "Test scriptlerini çalıştırmak ister misiniz? (y/n)"
if ($runTests -eq "y" -or $runTests -eq "Y") {
    Write-Host "🧪 Test scriptleri çalıştırılıyor..." -ForegroundColor Yellow
    
    Write-Host "  - Telegram testi..." -ForegroundColor Cyan
    npm run test-telegram
    if ($LASTEXITCODE -ne 0) {
        Write-Host "  ⚠️  Telegram testi başarısız (devam ediliyor...)" -ForegroundColor Yellow
    }
    
    Write-Host "  - Checker testi..." -ForegroundColor Cyan
    npm run test-checker
    if ($LASTEXITCODE -ne 0) {
        Write-Host "  ⚠️  Checker testi başarısız (devam ediliyor...)" -ForegroundColor Yellow
    }
}

# 7. PM2 ile başlat
Write-Host ""
Write-Host "🚀 Bot PM2 ile başlatılıyor..." -ForegroundColor Yellow

# Eğer bot zaten çalışıyorsa, önce durdur
$pm2List = pm2 list 2>&1
if ($pm2List -match "tesla-bot") {
    Write-Host "⚠️  Bot zaten çalışıyor. Yeniden başlatılıyor..." -ForegroundColor Yellow
    npm run pm2:stop
    Start-Sleep -Seconds 2
}

# Bot'u başlat
npm run pm2:start
Start-Sleep -Seconds 3

# Durumu kontrol et
$pm2Status = pm2 list 2>&1
if ($pm2Status -match "online") {
    Write-Host "✅ Bot başarıyla başlatıldı!" -ForegroundColor Green
} else {
    Write-Host "❌ HATA: Bot başlatılamadı! Logları kontrol edin: npm run pm2:logs" -ForegroundColor Red
    exit 1
}

# 8. PM2 startup script (opsiyonel)
Write-Host ""
$setupStartup = Read-Host "PM2 startup script'i kurmak ister misiniz? (sistem açılışında otomatik başlatma) (y/n)"
if ($setupStartup -eq "y" -or $setupStartup -eq "Y") {
    Write-Host "📝 PM2 startup script kuruluyor..." -ForegroundColor Yellow
    pm2 startup
    pm2 save
    Write-Host "✅ PM2 startup script kuruldu" -ForegroundColor Green
}

# 9. Özet
Write-Host ""
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "✅ DEPLOYMENT TAMAMLANDI!" -ForegroundColor Green
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "📊 Bot durumu:" -ForegroundColor Yellow
npm run pm2:status
Write-Host ""
Write-Host "📝 Yararlı komutlar:" -ForegroundColor Yellow
Write-Host "  - Durum: npm run pm2:status" -ForegroundColor White
Write-Host "  - Loglar: npm run pm2:logs" -ForegroundColor White
Write-Host "  - Monitoring: npm run pm2:monit" -ForegroundColor White
Write-Host "  - Yeniden başlat: npm run pm2:restart" -ForegroundColor White
Write-Host "  - Durdur: npm run pm2:stop" -ForegroundColor White
Write-Host ""
Write-Host "🎉 Bot artık çalışıyor! Tesla sayfasını kontrol etmeye başlayacak." -ForegroundColor Green
Write-Host ""

