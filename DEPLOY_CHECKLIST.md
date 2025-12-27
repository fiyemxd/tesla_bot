# ✅ Deployment Kontrol Listesi

Bu checklist'i kullanarak deployment'ı adım adım takip edebilirsiniz.

## 📋 Ön Hazırlık

### Sistem Gereksinimleri
- [ ] Node.js v18+ yüklü (`node --version`)
- [ ] npm yüklü (`npm --version`)
- [ ] İnternet bağlantısı çalışıyor
- [ ] Sunucu/PC erişim izinleri hazır

### Telegram Hazırlığı
- [ ] Telegram bot oluşturuldu (@BotFather)
- [ ] Bot token alındı
- [ ] Chat ID öğrenildi (@userinfobot)
- [ ] Test mesajı gönderildi ve başarılı oldu

## 🔧 Kurulum

### 1. Proje Dosyaları
- [ ] Proje dosyaları sunucuya yüklendi
- [ ] `package.json` mevcut
- [ ] `ecosystem.config.cjs` mevcut
- [ ] `env.example` mevcut

### 2. Bağımlılıklar
- [ ] `npm install` çalıştırıldı
- [ ] `npx playwright install chromium` çalıştırıldı
- [ ] Tüm bağımlılıklar başarıyla yüklendi

### 3. Yapılandırma
- [ ] `.env` dosyası oluşturuldu (`cp env.example .env`)
- [ ] `TELEGRAM_BOT_TOKEN` ayarlandı
- [ ] `TELEGRAM_CHAT_ID` ayarlandı
- [ ] `TESLA_ORDER_URL` kontrol edildi (opsiyonel)
- [ ] `CRON_EXPRESSION` ayarlandı (opsiyonel)
- [ ] `MAX_RETRIES` ve `RETRY_DELAY` ayarlandı (opsiyonel)

## 🧪 Test

### Test Scriptleri
- [ ] `npm run test-telegram` - Başarılı ✅
- [ ] `npm run test-checker` - Başarılı ✅
- [ ] `npm run test-flow` - Başarılı ✅

### Manuel Test
- [ ] `npm run check` - Tek seferlik kontrol çalıştı
- [ ] Sonuç doğru görünüyor
- [ ] Loglar hatasız

## 🚀 Deployment

### PM2 Kurulumu
- [ ] PM2 global olarak yüklü (`npm install -g pm2`)
- [ ] PM2 versiyonu kontrol edildi (`pm2 --version`)

### Bot Başlatma
- [ ] `npm run pm2:start` çalıştırıldı
- [ ] Bot başarıyla başlatıldı
- [ ] `npm run pm2:status` - Bot "online" durumda

### PM2 Startup (Opsiyonel)
- [ ] `pm2 startup` çalıştırıldı
- [ ] Verilen komut root olarak çalıştırıldı
- [ ] `pm2 save` çalıştırıldı
- [ ] Sistem yeniden başlatıldı ve bot otomatik başladı (test)

## 📊 Monitoring

### İlk Kontroller
- [ ] `npm run pm2:logs` - Loglar hatasız görünüyor
- [ ] İlk kontrol tamamlandı (5 dakika bekle)
- [ ] Health check logları görünüyor
- [ ] Bot düzgün çalışıyor

### Sürekli Monitoring
- [ ] Loglar düzenli kontrol ediliyor
- [ ] Health check istatistikleri takip ediliyor
- [ ] Bildirimler geliyor (test edildi)

## 🔄 Güncelleme Planı

### Güncelleme Adımları
- [ ] Bot durduruldu (`npm run pm2:stop`)
- [ ] Kod güncellendi (git pull veya manuel)
- [ ] Bağımlılıklar güncellendi (`npm install`)
- [ ] Bot yeniden başlatıldı (`npm run pm2:restart`)
- [ ] Test edildi ve çalışıyor

## 🛡️ Güvenlik

### Güvenlik Kontrolleri
- [ ] `.env` dosyası `.gitignore`'da
- [ ] `.env` dosyası commit edilmedi
- [ ] Sunucu erişim izinleri sınırlandı
- [ ] PM2 process'leri sadece yetkili kullanıcılar yönetebiliyor
- [ ] Loglar düzenli kontrol ediliyor

## 📝 Dokümantasyon

### Dokümantasyon Kontrolü
- [ ] README.md okundu
- [ ] DEPLOY.md okundu
- [ ] Tüm komutlar anlaşıldı
- [ ] Sorun giderme bölümü okundu

## ✅ Final Kontrol

### Son Kontroller
- [ ] Bot çalışıyor (`npm run pm2:status`)
- [ ] Loglar hatasız (`npm run pm2:logs`)
- [ ] Test bildirimi geldi
- [ ] İlk kontrol tamamlandı
- [ ] Health check logları görünüyor
- [ ] Her şey beklendiği gibi çalışıyor

## 🎉 Deployment Tamamlandı!

Tüm maddeleri işaretlediyseniz, bot başarıyla deploy edilmiştir!

---

**Not:** Bu checklist'i deployment sırasında kullanın ve her adımı tamamladıktan sonra işaretleyin.

