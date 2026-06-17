const nodemailer = require('nodemailer');

function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: process.env.SMTP_USER
      ? {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        }
      : undefined,
  });
}

async function sendPasswordResetEmail(to, resetUrl) {
  const transporter = createTransporter();

  await transporter.sendMail({
    from: process.env.MAIL_FROM || 'no-reply@example.com',
    to,
    subject: 'パスワード再設定のご案内',
    text: `以下のURLからパスワードを再設定してください。\n\n${resetUrl}\n\nこのURLは1時間で無効になります。`,
  });
}

async function sendInvitationEmail(to, inviteUrl) {
  const transporter = createTransporter();

  await transporter.sendMail({
    from: process.env.MAIL_FROM || 'no-reply@example.com',
    to,
    subject: 'ユーザー管理アプリへの招待',
    text: `ユーザー管理アプリに招待されました。\n\n以下のURLからアカウントを作成してください。\n\n${inviteUrl}\n\nこのURLは7日間で無効になります。`,
  });
}

module.exports = {
  sendPasswordResetEmail,
  sendInvitationEmail,
};
