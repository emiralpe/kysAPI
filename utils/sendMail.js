const nodemailer = require('nodemailer');

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;

  const host = process.env.MAIL_HOST;
  const port = Number(process.env.MAIL_PORT) || 587;
  const secure = process.env.MAIL_SECURE === 'true';
  const user = process.env.MAIL_USER;
  const pass = process.env.MAIL_PASS;

  if (!host || !user || !pass) {
    throw new Error('MAIL_* SMTP yapilandirmasi eksik.');
  }

  transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });

  return transporter;
};

/**
 * Genel e-posta gonderim yardimcisi (FAZ 3 ve FAZ 10'da kullanilacak).
 */
const sendMail = async ({ to, subject, html, text }) => {
  const mailer = getTransporter();
  const from = process.env.MAIL_FROM || process.env.MAIL_USER;

  return mailer.sendMail({
    from,
    to,
    subject,
    text,
    html,
  });
};

/**
 * Yeni olusturulan hesaplara giris bilgilerini gonderir.
 */
const sendCredentialsMail = async ({ to, fullName, roleLabel, password }) => {
  const subject = 'KYS Hesap Giris Bilgileriniz';
  const text = [
    `Merhaba ${fullName || 'Kullanici'},`,
    '',
    `${roleLabel || 'KYS'} hesabiniz olusturulmustur.`,
    `E-posta: ${to}`,
    `Gecici Sifre: ${password}`,
    '',
    'Ilk girisinizde guvenliginiz icin sifrenizi degistirmeniz gerekmektedir.',
  ].join('\n');

  const html = `
    <p>Merhaba <strong>${fullName || 'Kullanici'}</strong>,</p>
    <p>${roleLabel || 'KYS'} hesabiniz sistem yoneticisi tarafindan olusturulmustur.</p>
    <ul>
      <li><strong>E-posta:</strong> ${to}</li>
      <li><strong>Gecici Sifre:</strong> <code>${password}</code></li>
    </ul>
    <p>Ilk girisinizde islem yapabilmek icin sifrenizi degistirmeniz gerekmektedir.</p>
  `;

  return sendMail({ to, subject, text, html });
};

module.exports = {
  sendMail,
  sendCredentialsMail,
};
