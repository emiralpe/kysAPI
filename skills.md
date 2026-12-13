# skills.md — Backend Skill
## Model Yazma
- Mongoose schema + softDelete plugin + toJSON plugin.
- Referans alanlar populate edilebilir olmalı.
## Auth
- Access token: 15dk. Refresh token: DB’de hash’li saklanır, rotate edilir.
- requirePasswordChange middleware’i `/auth/change-password` hariç her isteği engeller.
## Swagger
- Her route dosyasında @swagger JSDoc; `bearerAuth` scheme kullan.
## Audit
- Onay/red/silme/login aksiyonlarında AuditLog.create() çağrılır; before/after snapshot alınır.