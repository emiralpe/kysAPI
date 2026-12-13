# Kulüp Yönetim Sistemi (KYS) Backend API

## Proje Tanıtımı

KYS Backend API; üniversite öğrenci kulüplerinin, kulüp danışmanlarının, SKS personelinin ve yöneticilerin tek bir REST API üzerinden işlem yapmasını sağlayan Node.js backend uygulamasıdır.

Sistem; kimlik doğrulama, rol bazlı yetkilendirme, kulüp ve üye yönetimi, evrak/faaliyet süreçleri, talep onayları, dashboard metrikleri, audit log kayıtları ve dosya yükleme özelliklerini içerir.

## Kullanılan Teknolojiler

- Node.js
- Express.js
- MongoDB ve Mongoose
- JSON Web Token (JWT) - access + refresh token
- bcryptjs
- Multer
- Nodemailer
- express-validator
- express-rate-limit
- express-mongo-sanitize
- Helmet ve CORS
- Swagger UI / swagger-jsdoc
- Morgan
- dotenv

## Kurulum Adımları

### 1. Bağımlılıkları yükleyin

```bash
npm install
```

### 2. `.env` dosyasını oluşturun

Kök dizinde `.env` dosyası oluşturup aşağıdaki örnek değerleri düzenleyin:

```env
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000

MONGO_URI=mongodb://127.0.0.1:27017/kys_db

JWT_ACCESS_SECRET=guclu-ve-benzersiz-access-secret
JWT_ACCESS_EXPIRES=15m
JWT_REFRESH_SECRET=guclu-ve-benzersiz-refresh-secret
JWT_REFRESH_EXPIRES=7d

MAIL_HOST=smtp.example.com
MAIL_PORT=587
MAIL_SECURE=false
MAIL_USER=noreply@example.com
MAIL_PASS=mail-sifre
MAIL_FROM="KYS Bilgilendirme <noreply@example.com>"

ADMIN_EMAIL=admin@kys.edu.tr
ADMIN_PASSWORD=GeciciAdminSifre123!

SWAGGER_ENABLED=true
```

`JWT_*_SECRET` değerlerini üretim ortamında uzun ve rastgele anahtarlarla değiştirin. `CORS_ORIGIN` sadece izin verilen frontend adresini içermelidir.

### 3. MongoDB'yi başlatın

Yerel MongoDB veya MongoDB Atlas bağlantısı kullanılabilir. `MONGO_URI` değeri ilgili bağlantı adresine ayarlanmalıdır.

### 4. İlk kullanıcıları seed edin

```bash
npm run seed
```

Seed işlemi; admin, SKS personeli, danışman ve örnek kulüp hesaplarını oluşturur veya günceller. Oluşturulan geçici şifreler terminalde gösterilir. İlk girişten sonra şifre değiştirme akışı kullanılmalıdır.

## Çalıştırma Komutları

```bash
# Geliştirme sunucusu (nodemon)
npm run dev

# Production benzeri normal başlatma
npm start

# İlk kullanıcıları seed et
npm run seed

# Swagger JSON dosyasını docs/swagger.json olarak üret
npm run swagger:build
```

Varsayılan API adresi:

```text
http://localhost:5000
```

## API Dokümantasyonu (/api-docs)

Sunucu çalışırken Swagger UI'a şu adres üzerinden erişilebilir:

```text
http://localhost:5000/api-docs
```

Swagger UI'da **Authorize** seçeneğine login yanıtındaki `accessToken` değeri girilebilir.

Hazır OpenAPI dosyası:

```text
docs/swagger.json
```

## Klasör Yapısı (Flat Mimari)

Proje kök dizinde düz (flat) bir yapı kullanır; `src/` klasörü bulunmaz.

```text
kysAPI/
├── app.js                  # Express uygulaması, middleware ve route mount'ları
├── seed-auth.js            # İlk kullanıcı seed scripti
├── package.json
├── package-lock.json
├── .env                    # Yerel ortam değişkenleri (Git'e eklenmez)
├── .gitignore
├── config/
│   ├── db.js               # MongoDB bağlantısı
│   └── swagger.js          # OpenAPI/Swagger yapılandırması
├── controllers/            # İş kuralları ve endpoint kontrolcüleri
├── routes/                 # Express route tanımları ve Swagger JSDoc
├── middleware/             # Auth, rol, validation, hata ve güvenlik middleware'leri
├── models/                 # Mongoose modelleri
│   └── plugins/            # Soft delete, password hash ve JSON plugin'leri
├── utils/                  # Dashboard, club query, token, mail ve dosya yardımcıları
├── uploads/                # Multer ile yüklenen dosyalar
└── docs/
    └── swagger.json        # Üretilmiş OpenAPI dokümantasyonu
```

## Güvenlik ve Performans Özeti

- **JWT kimlik doğrulama:** Kısa ömürlü access token ve rotate edilen refresh token.
- **Rol bazlı yetkilendirme:** Admin, SKS, danışman ve kulüp rollerinin endpoint erişimi ayrıştırılmıştır.
- **İlk şifre kontrolü:** `mustChangePassword` aktif kullanıcıların korumalı işlemlerini engeller.
- **Girdi doğrulama:** `express-validator` ile e-posta, tarih, ObjectId, zorunlu alan ve liste kontrolleri.
- **Merkezi hata yönetimi:** Mongoose Validation/Cast/DuplicateKey ve JWT hataları standart response formatında döner.
- **Mongo injection koruması:** `express-mongo-sanitize` kullanıcı girdilerini temizler.
- **HTTP güvenlik başlıkları:** `helmet` ile güvenli varsayılan başlıklar eklenir.
- **Sıkı CORS:** Sadece `.env` içindeki `CORS_ORIGIN` adresi kabul edilir.
- **Rate limit:** Login için 15 dakikada 5, refresh için dakikada 20, genel API için 15 dakikada 100 istek sınırı.
- **Soft delete:** Silinen kayıtlar varsayılan sorgularda görünmez; ilgili modellerde geri yükleme desteği vardır.
- **Audit log:** Kritik hesap, onay/red, silme ve kimlik doğrulama işlemleri kayıt altına alınır.
- **Dosya yükleme:** Multer ile dosya türü ve boyut kontrolleri uygulanır.
- **MongoDB aggregation:** Dashboard metrikleri için aggregation kullanılarak gereksiz veri çekimi azaltılır.
- **Standart response:** Başarılı ve hata yanıtlarında tutarlı `{ success, message, data, errors }` biçimi korunur.

## Önemli Notlar

- Production ortamında `NODE_ENV=production` ve `SWAGGER_ENABLED=false` ayarlanmalıdır.
- `.env` dosyasını ve gerçek secret değerlerini kaynak kontrolüne eklemeyin.
- `uploads/` klasöründeki kullanıcı dosyalarını production ortamında kalıcı ve yedeklenen bir depolama alanına taşıyın.
