# 🚗 Tesla Sipariş Monitoring Bot

Etik ve üretim kalitesinde bir Tesla araç sipariş durumu izleme botu. Bot, Tesla sipariş sayfasını düzenli olarak kontrol eder ve sipariş durumu **UNAVAILABLE**'dan **AVAILABLE**'a geçtiğinde Telegram üzerinden bildirim gönderir.

## 🚀 Hızlı Başlangıç

### Otomatik Deployment (Önerilen)

**Windows:**
```powershell
.\deploy.ps1
```

**Linux/Mac:**
```bash
chmod +x deploy.sh
./deploy.sh
```

### Manuel Kurulum

```bash
# 1. Bağımlılıkları yükle
npm install
npx playwright install chromium

# 2. .env dosyasını oluştur ve yapılandır
cp env.example .env  # Linux/Mac
copy env.example .env  # Windows
# .env dosyasını düzenle: TELEGRAM_BOT_TOKEN ve TELEGRAM_CHAT_ID

# 3. Test et
npm run test-telegram

# 4. PM2 ile başlat
npm install -g pm2
npm run pm2:start
```

**Detaylı deployment kılavuzu için:** [DEPLOY.md](DEPLOY.md)

## ⚠️ ÖNEMLİ KURALLAR

- ✅ Bot **sadece** sayfa içeriğini okur
- ✅ Bot **hiçbir sipariş** yapmaz
- ✅ Bot login, CAPTCHA veya rate limit'leri bypass etmez
- ✅ Bot etik web scraping uygulamalarına uyar
- ✅ Bot sadece **durum değişikliği** olduğunda bildirim gönderir

## 📋 Özellikler

- ✅ **Playwright** ile güvenilir sayfa kontrolü
- ✅ **Çoklu strateji** ile DOM değişikliklerine karşı dayanıklı kontrol
- ✅ **Durum takibi** ile gereksiz bildirimlerin önlenmesi
- ✅ **Telegram bildirimleri** ile anlık uyarılar
- ✅ **Zamanlanmış kontroller** (her 5-10 dakikada bir)
- ✅ **Detaylı logging** ile hata ayıklama
- ✅ **Environment variables** ile güvenli yapılandırma
- ✅ **Retry mekanizması** ile network hatalarına karşı dayanıklılık
- ✅ **Health check ve monitoring** ile sistem durumu takibi
- ✅ **PM2 desteği** ile production-ready process management

## 🏗️ Mimari

```
tesla_bot/
├── checker.js           # Tesla sayfasını kontrol eden servis
├── stateStore.js        # Durum saklama (JSON dosyası)
├── notifier.js          # Telegram bildirim servisi
├── scheduler.js         # Cron job yönetimi
├── index.js             # Ana giriş noktası
├── ecosystem.config.cjs # PM2 yapılandırması (CommonJS)
├── package.json         # Bağımlılıklar
├── env.example          # Örnek environment variables
├── test-checker.js      # Checker test scripti
├── test-telegram.js     # Telegram test scripti
├── test-full-flow.js    # Tam akış test scripti
└── README.md            # Bu dosya
```

## 🚀 Kurulum

### 1. Bağımlılıkları Yükleyin

```bash
npm install
```

### 2. Playwright Tarayıcılarını Yükleyin

```bash
npx playwright install chromium
```

### 3. Environment Variables Ayarlayın

`env.example` dosyasını `.env` olarak kopyalayın ve değerleri doldurun:

```bash
cp env.example .env
```

`.env` dosyasını düzenleyin:

```env
TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here
TELEGRAM_CHAT_ID=your_telegram_chat_id_here
TESLA_ORDER_URL=https://www.tesla.com/tr_tr/modely/design
CRON_EXPRESSION=*/5 * * * *
SEND_TEST_NOTIFICATION=false
```

### 4. Telegram Bot Oluşturma

1. Telegram'da [@BotFather](https://t.me/BotFather) ile konuşun
2. `/newbot` komutunu gönderin
3. Bot adını ve kullanıcı adını belirleyin
4. BotFather size bir token verecek, bunu `TELEGRAM_BOT_TOKEN` olarak ekleyin

### 5. Telegram Chat ID Öğrenme

1. Telegram'da [@userinfobot](https://t.me/userinfobot) ile konuşun
2. Bot size chat ID'nizi verecek, bunu `TELEGRAM_CHAT_ID` olarak ekleyin

## 🎯 Kullanım

### Botu Başlatma

```bash
npm start
```

### Tek Seferlik Kontrol

```bash
npm run check
```

### PM2 ile Production Ortamında Çalıştırma

PM2, production ortamında bot'u çalıştırmak için önerilen process manager'dır.

#### PM2 Kurulumu

```bash
npm install -g pm2
```

#### PM2 Komutları

```bash
# Bot'u başlat
npm run pm2:start

# Bot'u durdur
npm run pm2:stop

# Bot'u yeniden başlat
npm run pm2:restart

# Logları görüntüle
npm run pm2:logs

# Durumu kontrol et
npm run pm2:status

# Monitoring paneli
npm run pm2:monit

# Bot'u PM2'den kaldır
npm run pm2:delete
```

#### PM2 Avantajları

- ✅ **Otomatik restart**: Hata durumunda otomatik yeniden başlatma
- ✅ **Log yönetimi**: Merkezi log dosyaları (`logs/` klasöründe)
- ✅ **Monitoring**: CPU ve memory kullanımı takibi
- ✅ **Cluster mode**: İsteğe bağlı çoklu instance desteği
- ✅ **Startup script**: Sistem açılışında otomatik başlatma

#### PM2 Startup Script (Opsiyonel)

Sistem açılışında otomatik başlatmak için:

```bash
pm2 startup
pm2 save
```

## ⚙️ Yapılandırma

### Kontrol Sıklığı

`CRON_EXPRESSION` environment variable'ı ile kontrol sıklığını ayarlayabilirsiniz:

- **Her 5 dakikada bir**: `*/5 * * * *` (varsayılan)
- **Her 10 dakikada bir**: `*/10 * * * *`
- **Her 15 dakikada bir**: `*/15 * * * *`

Cron ifadesi formatı: `dakika saat gün ay haftanın-günü`

### Tesla URL'i

Farklı bir Tesla modeli veya sayfa kontrol etmek için `TESLA_ORDER_URL` değişkenini ayarlayın:

```env
TESLA_ORDER_URL=https://www.tesla.com/tr_tr/modely/design
```

### Retry Ayarları

Network hatalarına karşı retry mekanizması:

```env
# Maksimum deneme sayısı (varsayılan: 3)
MAX_RETRIES=3

# Her deneme arasındaki bekleme süresi milisaniye (varsayılan: 5000 = 5 saniye)
RETRY_DELAY=5000
```

### Günlük İstatistik Bildirimi

Gün sonunda Telegram'a otomatik istatistik raporu:

```env
# Gün sonunda istatistik gönderme saati (format: HH:MM, varsayılan: 23:59)
DAILY_STATS_TIME=23:59
```

## 🔍 Nasıl Çalışır?

1. **Checker Service** (`checker.js`):
   - Playwright ile Tesla sayfasını açar
   - Sipariş butonunun varlığını ve aktifliğini kontrol eder
   - "Unavailable" metinlerini arar
   - Sonucu boolean olarak döndürür (true = AVAILABLE, false = UNAVAILABLE)

2. **State Store** (`stateStore.js`):
   - Son bilinen durumu `state.json` dosyasında saklar
   - Durum değişikliğini tespit eder
   - Sadece **UNAVAILABLE → AVAILABLE** geçişini bildirir

3. **Scheduler** (`scheduler.js`):
   - `node-cron` ile zamanlanmış kontroller yapar
   - Her kontrol döngüsünde checker'ı çalıştırır
   - Durum değişikliği varsa notifier'ı tetikler

4. **Notifier** (`notifier.js`):
   - Telegram bot API kullanarak bildirim gönderir
   - Sadece durum değişikliği olduğunda çalışır

## 📊 Logging

Bot, her kontrol döngüsünde detaylı loglar üretir:

```
[2024-01-15T10:00:00.000Z] Tesla sayfası kontrol ediliyor: https://www.tesla.com/tr_tr/modely/design
[2024-01-15T10:00:05.000Z] Sipariş butonu bulundu ve aktif: button:has-text("Order")
[2024-01-15T10:00:05.000Z] Kontrol tamamlandı. Durum: AVAILABLE
[2024-01-15T10:00:05.000Z] Durum değişmedi. Mevcut durum: AVAILABLE
```

## 🛡️ Hata Yönetimi

- **Sayfa yüklenemezse**: Bot güvenli tarafta kalır ve `UNAVAILABLE` döndürür
- **Selector bulunamazsa**: Birden fazla selector stratejisi denenir
- **Telegram hatası**: Bot çalışmaya devam eder, sadece bildirim gönderilemez
- **Timeout**: 30 saniye timeout ile uzun süren istekler engellenir
- **Network hataları**: Otomatik retry mekanizması (varsayılan: 3 deneme, 5 saniye bekleme)
- **Retry yapılabilir hatalar**: 
  - Network connection errors (ECONNREFUSED, ETIMEDOUT, ENOTFOUND)
  - Timeout errors
  - Navigation timeout errors

## 🔒 Güvenlik ve Etik

- ✅ Bot sadece **public** sayfa içeriğini okur
- ✅ Bot **rate limiting**'e saygı gösterir (5-10 dakika aralıklarla kontrol)
- ✅ Bot **user agent** kullanır (tarayıcı gibi görünür)
- ✅ Bot **hiçbir otomatik işlem** yapmaz (sipariş, login, vb.)
- ✅ Bot **robots.txt** ve etik scraping kurallarına uyar

## 📝 Durum Dosyası

Bot, son bilinen durumu `state.json` dosyasında saklar:

```json
{
  "available": false,
  "lastCheck": "2024-01-15T10:00:00.000Z"
}
```

Bu dosya otomatik olarak oluşturulur ve güncellenir.

## 🐛 Sorun Giderme

### Bot çalışmıyor

1. `.env` dosyasının doğru yapılandırıldığından emin olun
2. `npm install` komutunu çalıştırdığınızdan emin olun
3. Playwright tarayıcılarının yüklü olduğundan emin olun: `npx playwright install chromium`

### Bildirimler gelmiyor

1. Telegram bot token'ının doğru olduğundan emin olun
2. Chat ID'nin doğru olduğundan emin olun
3. Bot'un Telegram'da aktif olduğundan emin olun
4. Test bildirimi göndermeyi deneyin: `npm run test-telegram`

### Sayfa kontrolü başarısız

1. Tesla URL'inin doğru olduğundan emin olun
2. İnternet bağlantınızı kontrol edin
3. Tesla sayfasının erişilebilir olduğundan emin olun
4. Logları kontrol edin

### Network hataları

1. Retry mekanizması otomatik devreye girer
2. `MAX_RETRIES` ve `RETRY_DELAY` değerlerini kontrol edin
3. İnternet bağlantınızı kontrol edin
4. Tesla web sitesinin erişilebilir olduğundan emin olun

### PM2 sorunları

1. PM2'nin yüklü olduğundan emin olun: `pm2 --version`
2. Logları kontrol edin: `npm run pm2:logs`
3. Durumu kontrol edin: `npm run pm2:status`
4. Gerekirse bot'u yeniden başlatın: `npm run pm2:restart`

## 📄 Lisans

MIT

## ⚠️ Yasal Uyarı

Bu bot sadece **eğitim ve kişisel kullanım** amaçlıdır. Tesla'nın kullanım şartlarına ve yerel yasalara uygun kullanın. Bot, Tesla'nın hizmetlerini kötüye kullanmak için tasarlanmamıştır.

## 🤝 Katkıda Bulunma

Öneriler ve iyileştirmeler için issue açabilir veya pull request gönderebilirsiniz.

