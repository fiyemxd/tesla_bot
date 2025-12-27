# 🚀 Deployment Kılavuzu

Bu kılavuz, Tesla Bot'u production ortamına deploy etmek için gereken tüm adımları içerir.

## ✅ Deploy Öncesi Kontrol Listesi

- [ ] Node.js yüklü (v18 veya üzeri önerilir)
- [ ] PM2 yüklü (`npm install -g pm2`)
- [ ] Playwright tarayıcıları yüklü (`npx playwright install chromium`)
- [ ] `.env` dosyası oluşturuldu ve yapılandırıldı
- [ ] Telegram bot token ve chat ID ayarlandı
- [ ] İnternet bağlantısı test edildi
- [ ] Test scriptleri çalıştırıldı ve başarılı oldu

## 📋 Adım Adım Deployment

### Otomatik Deployment (Önerilen)

#### Windows için:
```powershell
# PowerShell'de çalıştırın
.\deploy.ps1
```

#### Linux/Mac için:
```bash
# Bash'te çalıştırın
chmod +x deploy.sh
./deploy.sh
```

### Manuel Deployment

### 1. Projeyi Sunucuya Yükleme

#### Yerel Makineden Sunucuya (SSH ile):

```bash
# Projeyi sıkıştır
tar -czf tesla-bot.tar.gz --exclude=node_modules --exclude=.git --exclude=logs --exclude=state.json .

# Sunucuya kopyala
scp tesla-bot.tar.gz user@your-server:/path/to/destination/

# Sunucuda aç
ssh user@your-server
cd /path/to/destination
tar -xzf tesla-bot.tar.gz
```

#### Git ile (Önerilen):

```bash
# Sunucuda
git clone <your-repo-url>
cd tesla-bot
```

### 2. Bağımlılıkları Yükleme

```bash
# Node.js bağımlılıklarını yükle
npm install

# Playwright tarayıcılarını yükle
npx playwright install chromium
```

### 3. Environment Variables Yapılandırma

```bash
# .env dosyasını oluştur
cp env.example .env

# .env dosyasını düzenle
nano .env  # veya vi .env
```

**Gerekli değişkenler:**

```env
# ZORUNLU
TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here
TELEGRAM_CHAT_ID=your_telegram_chat_id_here

# OPSİYONEL (varsayılan değerler mevcut)
TESLA_ORDER_URL=https://www.tesla.com/tr_tr/modely/design
CRON_EXPRESSION=*/5 * * * *
SEND_TEST_NOTIFICATION=false
MAX_RETRIES=3
RETRY_DELAY=5000
```

### 4. Test Scriptlerini Çalıştırma

Deploy öncesi test edin:

```bash
# Telegram bağlantısını test et
npm run test-telegram

# Checker'ı test et
npm run test-checker

# Tam akış testi
npm run test-flow
```

### 5. PM2 ile Başlatma

```bash
# PM2'yi global olarak yükle (eğer yoksa)
npm install -g pm2

# Bot'u başlat
npm run pm2:start

# Durumu kontrol et
npm run pm2:status

# Logları kontrol et
npm run pm2:logs
```

### 6. PM2 Startup Script (Sistem Açılışında Otomatik Başlatma)

Sistem yeniden başlatıldığında bot'un otomatik başlaması için:

```bash
# Startup script oluştur
pm2 startup

# Mevcut PM2 process'lerini kaydet
pm2 save
```

**Not:** `pm2 startup` komutu size bir komut verecek, onu root olarak çalıştırmanız gerekebilir.

### 7. Monitoring ve Bakım

```bash
# Durumu kontrol et
npm run pm2:status

# Logları görüntüle (canlı)
npm run pm2:logs

# Monitoring paneli
npm run pm2:monit

# Bot'u yeniden başlat
npm run pm2:restart

# Bot'u durdur
npm run pm2:stop
```

## 🔧 Yapılandırma Detayları

### Kontrol Sıklığı

`CRON_EXPRESSION` ile kontrol sıklığını ayarlayın:

```env
# Her 5 dakikada bir (varsayılan)
CRON_EXPRESSION=*/5 * * * *

# Her 10 dakikada bir
CRON_EXPRESSION=*/10 * * * *

# Her 15 dakikada bir
CRON_EXPRESSION=*/15 * * * *

# Her saat başı
CRON_EXPRESSION=0 * * * *
```

### Retry Ayarları

Network hatalarına karşı retry mekanizması:

```env
# Maksimum deneme sayısı (varsayılan: 3)
MAX_RETRIES=3

# Her deneme arası bekleme süresi (milisaniye, varsayılan: 5000)
RETRY_DELAY=5000
```

### Log Yönetimi

PM2 logları `logs/` klasöründe saklanır:

- `logs/pm2-error.log` - Hata logları
- `logs/pm2-out.log` - Standart çıktı logları
- `logs/pm2-combined.log` - Birleşik loglar

Log rotasyonu için PM2'in kendi modülünü kullanabilirsiniz:

```bash
pm2 install pm2-logrotate
```

## 🐛 Sorun Giderme

### Bot başlamıyor

1. `.env` dosyasının doğru yapılandırıldığından emin olun
2. PM2 loglarını kontrol edin: `npm run pm2:logs`
3. Node.js versiyonunu kontrol edin: `node --version`
4. Bağımlılıkların yüklü olduğundan emin olun: `npm install`

### Bildirimler gelmiyor

1. Telegram bot token'ını kontrol edin: `npm run test-telegram`
2. Chat ID'yi kontrol edin
3. Bot'un Telegram'da aktif olduğundan emin olun
4. İnternet bağlantısını kontrol edin

### Network hataları

1. Retry mekanizması otomatik devreye girer
2. `MAX_RETRIES` ve `RETRY_DELAY` değerlerini artırabilirsiniz
3. Tesla web sitesinin erişilebilir olduğundan emin olun

### PM2 sorunları

1. PM2'yi yeniden yükleyin: `npm install -g pm2`
2. PM2'yi temizleyin: `pm2 kill` (dikkatli kullanın!)
3. Bot'u silip yeniden başlatın: `npm run pm2:delete && npm run pm2:start`

## 📊 Monitoring

### Health Check

Bot, her 10 kontrolde bir ve her saat başı health check logları üretir:

```
====================================
📊 HEALTH CHECK & İSTATİSTİKLER
====================================
Uptime: 120 dakika
Toplam Kontrol: 24
Başarılı: 23 (95.83%)
Başarısız: 1
Gönderilen Bildirim: 1
Son Kontrol: 2024-01-15T10:00:00.000Z
Son Kontrol Süresi: 5234ms
====================================
```

### PM2 Monitoring

```bash
# Canlı monitoring
npm run pm2:monit

# Detaylı bilgi
pm2 describe tesla-bot

# Process bilgileri
pm2 info tesla-bot
```

## 🔄 Güncelleme

Bot'u güncellerken:

```bash
# Bot'u durdur
npm run pm2:stop

# Kodu güncelle (git pull veya manuel)
git pull  # veya manuel güncelleme

# Bağımlılıkları güncelle
npm install

# Bot'u yeniden başlat
npm run pm2:restart
```

## 🛡️ Güvenlik

1. **`.env` dosyasını asla commit etmeyin** (`.gitignore`'da zaten var)
2. **Telegram bot token'ını güvende tutun**
3. **Sunucu erişim izinlerini sınırlayın**
4. **Düzenli olarak logları kontrol edin**
5. **PM2 process'lerini sadece yetkili kullanıcılar yönetebilmeli**

## 📝 Önemli Notlar

- Bot, `state.json` dosyasını kullanarak son durumu saklar
- İlk çalıştırmada durum `UNAVAILABLE` olarak başlar
- Sadece `UNAVAILABLE → AVAILABLE` geçişinde bildirim gönderilir
- Bot, hata durumunda güvenli tarafta kalır (UNAVAILABLE döndürür)

## ✅ Deployment Sonrası Kontrol

1. ✅ PM2 status: `npm run pm2:status` - Bot "online" olmalı
2. ✅ Loglar: `npm run pm2:logs` - Hata olmamalı
3. ✅ Test bildirimi: `npm run test-telegram` - Başarılı olmalı
4. ✅ İlk kontrol: Birkaç dakika bekleyip logları kontrol edin

## 🎉 Başarılı Deployment!

Bot artık production ortamında çalışıyor. Tesla sayfasını düzenli olarak kontrol edecek ve durum değişikliğinde size Telegram'dan bildirim gönderecek.

