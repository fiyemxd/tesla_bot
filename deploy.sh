#!/bin/bash

# Tesla Bot Deployment Script
# Bu script, bot'u production ortamına deploy etmek için gereken adımları otomatikleştirir

set -e  # Hata durumunda dur

echo "====================================="
echo "🚗 Tesla Bot Deployment Script"
echo "====================================="
echo ""

# Renkler
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Hata fonksiyonu
error() {
    echo -e "${RED}❌ HATA: $1${NC}"
    exit 1
}

# Başarı fonksiyonu
success() {
    echo -e "${GREEN}✅ $1${NC}"
}

# Uyarı fonksiyonu
warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

# Kontrol fonksiyonu
check_command() {
    if ! command -v $1 &> /dev/null; then
        error "$1 yüklü değil. Lütfen önce yükleyin."
    fi
}

# 1. Gerekli komutları kontrol et
echo "📋 Gerekli komutlar kontrol ediliyor..."
check_command node
check_command npm
success "Node.js ve npm yüklü"

# 2. Node.js versiyonunu kontrol et
NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    warning "Node.js v18 veya üzeri önerilir. Mevcut versiyon: $(node --version)"
fi

# 3. PM2 kontrolü
if ! command -v pm2 &> /dev/null; then
    warning "PM2 yüklü değil. Yükleniyor..."
    npm install -g pm2
    success "PM2 yüklendi"
else
    success "PM2 yüklü"
fi

# 4. .env dosyası kontrolü
if [ ! -f .env ]; then
    warning ".env dosyası bulunamadı. env.example'dan oluşturuluyor..."
    if [ -f env.example ]; then
        cp env.example .env
        warning "Lütfen .env dosyasını düzenleyip gerekli değerleri girin!"
        warning "Özellikle TELEGRAM_BOT_TOKEN ve TELEGRAM_CHAT_ID'yi ayarlayın."
        read -p "Devam etmek için Enter'a basın (Ctrl+C ile iptal edebilirsiniz)..."
    else
        error "env.example dosyası bulunamadı!"
    fi
else
    success ".env dosyası mevcut"
fi

# 5. Bağımlılıkları yükle
echo ""
echo "📦 Bağımlılıklar yükleniyor..."
npm install
success "Bağımlılıklar yüklendi"

# 6. Playwright tarayıcılarını yükle
echo ""
echo "🌐 Playwright tarayıcıları yükleniyor..."
npx playwright install chromium
success "Playwright tarayıcıları yüklendi"

# 7. Test scriptlerini çalıştır (opsiyonel)
echo ""
read -p "Test scriptlerini çalıştırmak ister misiniz? (y/n): " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "🧪 Test scriptleri çalıştırılıyor..."
    
    echo "  - Telegram testi..."
    npm run test-telegram || warning "Telegram testi başarısız (devam ediliyor...)"
    
    echo "  - Checker testi..."
    npm run test-checker || warning "Checker testi başarısız (devam ediliyor...)"
fi

# 8. PM2 ile başlat
echo ""
echo "🚀 Bot PM2 ile başlatılıyor..."

# Eğer bot zaten çalışıyorsa, önce durdur
if pm2 list | grep -q "tesla-bot"; then
    warning "Bot zaten çalışıyor. Yeniden başlatılıyor..."
    npm run pm2:stop
    sleep 2
fi

# Bot'u başlat
npm run pm2:start
sleep 3

# Durumu kontrol et
if pm2 list | grep -q "online"; then
    success "Bot başarıyla başlatıldı!"
else
    error "Bot başlatılamadı! Logları kontrol edin: npm run pm2:logs"
fi

# 9. PM2 startup script (opsiyonel)
echo ""
read -p "PM2 startup script'i kurmak ister misiniz? (sistem açılışında otomatik başlatma) (y/n): " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "📝 PM2 startup script kuruluyor..."
    pm2 startup
    pm2 save
    success "PM2 startup script kuruldu"
fi

# 10. Özet
echo ""
echo "====================================="
echo "✅ DEPLOYMENT TAMAMLANDI!"
echo "====================================="
echo ""
echo "📊 Bot durumu:"
npm run pm2:status
echo ""
echo "📝 Yararlı komutlar:"
echo "  - Durum: npm run pm2:status"
echo "  - Loglar: npm run pm2:logs"
echo "  - Monitoring: npm run pm2:monit"
echo "  - Yeniden başlat: npm run pm2:restart"
echo "  - Durdur: npm run pm2:stop"
echo ""
echo "🎉 Bot artık çalışıyor! Tesla sayfasını kontrol etmeye başlayacak."
echo ""

