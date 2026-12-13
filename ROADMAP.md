📦 FAZ 0 – Proje Kurulumu ve İskelet
□ 0.1 Proje klasörünü oluştur, npm init -y ile başlat
□ 0.2 Bağımlılıkları yükle:
express, mongoose, jsonwebtoken, bcryptjs, dotenv

nodemailer, multer, cors, helmet, morgan

express-validator, express-rate-limit

swagger-ui-express, swagger-jsdoc [YENİ]

nodemon (dev)

□ 0.3 Klasör yapısını oluştur:
text
src/
 ├── config/       (db.js, mail.js, swagger.js)
 ├── models/       (plugins/ softDelete.js)
 ├── controllers/
 ├── routes/
 ├── middlewares/  (auth, role, errorHandler, upload, auditLogger, requirePasswordChange)
 ├── utils/        (generatePassword, sendMail, response, tokenUtils)
 └── app.js
server.js
.env
docs/swagger.json (veya JSDoc yorumları ile inline)
□ 0.4 .env dosyası: PORT, MONGO_URI, JWT_ACCESS_SECRET, JWT_ACCESS_EXPIRES, JWT_REFRESH_SECRET, JWT_REFRESH_EXPIRES, MAIL_*, ADMIN_EMAIL, ADMIN_PASSWORD, SWAGGER_ENABLED=true
□ 0.5 server.js + app.js iskeleti (helmet, cors, morgan, json parser, 404 & error handler)
□ 0.6 config/db.js MongoDB bağlantısı + GET /health testi
□ 0.7 [YENİ] config/swagger.js oluştur (swagger-jsdoc ile OpenAPI 3.0 base config)
□ 0.8 [YENİ] app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(spec)) — sadece NODE_ENV !== 'production' VEYA SWAGGER_ENABLED=true iken aktif
□ 0.9 [YENİ] Swagger'a JWT Bearer auth scheme ekle (bearerAuth), "Authorize" butonu çalışsın
🗄️ FAZ 1 – Mongoose Modelleri
1.0 – Ortak Plugin / Mixin [YENİ]
□ 1.0.1 models/plugins/softDelete.js yaz:
isDeleted: Boolean (default: false), deletedAt: Date, deletedBy: ObjectId

pre('find' | 'findOne' | 'findOneAndUpdate' | 'count') → default { isDeleted: false }

Instance method: softDelete(userId), restore()

.withDeleted() query helper (admin için)

□ 1.0.2 models/plugins/toJSON.js — _id → id, __v gizle
1.A – Konfigürasyon Tabloları
□ 1.1 Faculty: name (softDelete plugin)
□ 1.2 Department: name, faculty (ref)
□ 1.3 DocumentType: name
□ 1.4 EventType: name
□ 1.5 Venue: name
□ 1.6 RequestType: name
1.B – Kullanıcı Modelleri
□ 1.7 Student: firstName, lastName, studentNumber (unique), phone, email, faculty (ref), department (ref), classYear (softDelete)
□ 1.8 Admin: email, password, role: 'admin', tokenVersion: Number (default 0) [YENİ – refresh revoke]
□ 1.9 SKSStaff: alanlar + mustChangePassword, tokenVersion
□ 1.10 Advisor: alanlar + mustChangePassword, tokenVersion
□ 1.11 Club: alanlar + mustChangePassword, advisor (ref), tokenVersion (softDelete)
1.C – İşlevsel Modeller
□ 1.12 Document (softDelete) – evrak
□ 1.13 ActivityRequest (softDelete) – PDF A–F tüm alanlar
□ 1.14 Activity (softDelete) – gerçekleştirilen faaliyet
□ 1.15 ClubMember – club, student, joinDate, isActive, leaveDate
□ 1.16 Request (softDelete) – gelen/giden talep
1.D – Yeni Modeller [YENİ]
□ 1.17 RefreshToken:
user (ObjectId), userModel (enum: Admin|SKSStaff|Advisor|Club), token (hashed), expiresAt, revokedAt, replacedByToken, createdByIp, userAgent

TTL index: expiresAt (auto clean)

□ 1.18 AuditLog:
actor (ObjectId), actorModel (enum), actorEmail, action (create|update|delete|approve|reject|login|logout|password_change), entityType (Document|ActivityRequest|Request|Club|...), entityId, before (Mixed), after (Mixed), ip, userAgent, createdAt

Index: createdAt, actor, entityType+entityId

✅ Kontrol: Club.find() → silinmiş kulüp görünmüyor mu? Club.find().withDeleted() → hepsi görünüyor mu? RefreshToken TTL index Mongo'da oluştu mu?

🔐 FAZ 2 – Kimlik Doğrulama & Yetkilendirme (Refresh Token Dahil)
□ 2.1 utils/generatePassword.js
□ 2.2 utils/sendMail.js + sendCredentialsMail()
□ 2.3 utils/tokenUtils.js [YENİ]:
generateAccessToken(payload) → JWT (kısa, ör. 15 dk)

generateRefreshToken() → random string (crypto)

hashRefreshToken(raw) / verifyRefreshToken(raw, hash)

□ 2.4 middlewares/auth.js — Bearer access token doğrulama
□ 2.5 middlewares/role.js — role kontrolü
□ 2.6 middlewares/requirePasswordChange.js — mustChangePassword engeli (/auth/change-password ve /auth/logout/refresh hariç)
□ 2.7 Admin Login: POST /admin/login → { accessToken, refreshToken } (refresh DB'ye yazılır)
□ 2.8 Genel Login: POST /auth/login → aynı şekilde token çifti
□ 2.9 [YENİ] Refresh: POST /auth/refresh — body'de refresh token → yeni access + rotate edilmiş refresh (eski token revokedAt set edilir, replacedByToken işaretlenir)
□ 2.10 [YENİ] Logout: POST /auth/logout — refresh token'ı revoke et, tokenVersion arttır (opsiyonel tüm cihazlardan çıkış için /auth/logout-all)
□ 2.11 Şifre Değiştirme: PATCH /auth/change-password — eski şifre kontrol + hash + mustChangePassword: false + tokenVersion++ (tüm eski refresh'ler geçersiz) + audit log
□ 2.12 [YENİ] Login audit: başarılı/başarısız her login denemesi AuditLog'a yazılsın (başarısızda actor boş, email ile logla)
✅ Kontrol: Login → access ile korumalı endpoint → 15 dk sonra 401 → /auth/refresh ile yeni access al → devam edebiliyor musun? Eski refresh token tekrar kullanılabiliyor mu? (Kullanılamamalı!)

👑 FAZ 3 – Admin Modülleri
3.A – Hesap Yönetimi
□ 3.1 POST /admin/clubs + audit log
□ 3.2 POST /admin/sks + audit log
□ 3.3 POST /admin/advisors + audit log
□ 3.4 GET /admin/clubs, GET /admin/sks, GET /admin/advisors
3.B – Konfigürasyonlar
□ 3.5 Evrak Türleri: GET/POST/PUT/DELETE
□ 3.6 Etkinlik Türleri: aynı
□ 3.7 Mekanlar: aynı
□ 3.8 Fakülteler: aynı (silmede softDelete)
□ 3.9 Bölümler: aynı
□ 3.10 Talep Türleri: aynı
3.C – Öğrenci Bilgileri
□ 3.11 GET /admin/students (filtreleme + ?includeDeleted=true [YENİ])
□ 3.12 POST /admin/students
□ 3.13 PUT /admin/students/:id
□ 3.14 DELETE /admin/students/:id → soft delete
□ 3.15 [YENİ] PATCH /admin/students/:id/restore → geri yükle
3.D – Audit Log İzleme [YENİ]
□ 3.16 GET /admin/audit-logs — filtre: actor, entityType, entityId, action, dateRange, sayfalama
🎓 FAZ 4 – Öğrenci Kulübü Modülleri
Hepsi auth + role('club') + requirePasswordChange arkasında.

□ 4.1 GET /club/dashboard — 4 metrik (aggregation, isDeleted:false filter'ı otomatik)
□ 4.2–4.5 Evraklar CRUD (multipart – multer)
□ 4.6–4.9 Faaliyet Talepleri CRUD
□ 4.10–4.13 Gerçekleştirilen Faaliyetler CRUD
□ 4.14–4.16 Üyeler (ekle/listele/sil → soft delete)
□ 4.17–4.18 Gelen Talepler listele + onay/red (PATCH /club/requests/:id/status) → audit log
□ 4.19–4.22 Giden Talepler CRUD → audit log
🏢 FAZ 5 – SKS Personeli Modülleri
□ 5.1 GET /sks/dashboard — tüm kulüpler metriği
□ 5.2 Gelen Evraklar listele + onay/red → audit log
□ 5.3 Giden Evraklar CRUD
□ 5.4 Faaliyet onayları: PATCH /sks/activity-requests/:id/status → audit log
□ 5.5 Kulüpler listesi
□ 5.6 Kulüp detay
🧑‍🏫 FAZ 6 – Kulüp Danışmanı Modülleri
□ 6.1 GET /advisor/dashboard (danışmanın kulüpleri filtresi)
□ 6.2 GET /advisor/clubs + kulüp detayları
📁 FAZ 7 – Dosya Yükleme
□ 7.1 middlewares/upload.js — multer (pdf, docx, xlsx, jpg, png, mp4; boyut limiti)
□ 7.2 Statik servis: /uploads
□ 7.3 Ortak helper
□ 7.4 Rol bazlı dosya indirme endpoint'i (opsiyonel güvenlik)
🧪 FAZ 8 – Doğrulama, Hata Yönetimi ve Güvenlik
□ 8.1 express-validator şemaları
□ 8.2 Merkezi errorHandler (Mongoose duplicate, JWT hataları vb.)
□ 8.3 Standart response formatı: { success, data, message }
□ 8.4 express-rate-limit:
/auth/login → 5/15dk

[YENİ] /auth/refresh → 20/dk

□ 8.5 helmet + cors
□ 8.6 bcrypt pre-save hook (her kullanıcı modeli)
□ 8.7 [YENİ] middlewares/auditLogger.js — route handler'larda res.locals.auditMeta set edilerek controller'lardan veya middleware'den otomatik AuditLog oluştur; before/after snapshot'ları findById üzerinden al
□ 8.8 [YENİ] Örnek audit logger kullanımları: onay/red endpoint'leri, hesap oluşturma/silme, login/logout, şifre değiştirme
📖 FAZ 9 – Swagger UI (Dokümantasyon) [YENİ]
□ 9.1 Tüm modeller için OpenAPI schema (components/schemas)
□ 9.2 Ortak bearerAuth security scheme tanımı
□ 9.3 Endpoint JSDoc yorumlarını her route dosyasında yaz:
@swagger tag + tags: [Auth / Admin / Club / SKS / Advisor]

parameters, requestBody, responses (200/201/400/401/403/404)

Örnek payload'lar (özellikle ActivityRequest A–F için)

□ 9.4 /api-docs üzerinden "Authorize" → login response'undaki accessToken yapıştır → kilitli endpoint'ler açılıyor mu test et
□ 9.5 docs/ klasörü altında hazır swagger.json'u da üret (swagger-jsdoc build script'i) — Antigravity'de veya CI'da yeniden üretilebilsin
□ 9.6 Production'da Swagger kapalı mı kontrol (SWAGGER_ENABLED=false)
📧 FAZ 10 – Mail / Şifre Otomasyonu
□ 10.1 Şifre üretimi → admin hesap oluşturma akışlarına bağla
□ 10.2 HTML hoş geldin maili
□ 10.3 Mail başarısız olursa: hesap rollback veya retry kuyruğu
🧪 FAZ 11 – Test & Son Kontroller
□ 11.1 Postman/Thunder Client koleksiyonu
□ 11.2 Tüm roller login + yetki testleri (403 gerekenler)
□ 11.3 mustChangePassword akışı: erişim → 403; şifre değiştir → 200
□ 11.4 [YENİ] Refresh Token testleri:
Normal refresh → yeni access + rotated refresh

Eski refresh tekrar → 401

Logout sonrası refresh → 401

Süresi geçmiş refresh → 401

□ 11.5 [YENİ] Soft Delete testleri:
Sil → find listesinde yok

?includeDeleted=true → admin görüyor

Restore → geri geliyor

İlişkili kayıt (ör. bölüm silinen fakülte) hâlâ populate edilebiliyor mu?

□ 11.6 [YENİ] Audit Log testleri: her kritik aksiyonda (onay/red/silme/login) AuditLog kaydı oluşuyor mu?
□ 11.7 Dosya upload/download uçtan uca
□ 11.8 Dashboard aggregation boş veride 0 döndürüyor mu
□ 11.9 [YENİ] Swagger UI → tüm endpoint'ler listeleniyor, authorize çalışıyor, örnek istekler 200/201 alıyor
□ 11.10 README.md — kurulum, .env örneği, komutlar (npm run dev, npm run swagger:build vb.)