const nodemailer = require("nodemailer");

let transporter = null;

if (process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS) {
  transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT || 587),
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
}

async function sendEmail({ to, subject, html, text }) {
  if (!transporter) {
    console.log(`[DEV EMAIL] To: ${to} | Subject: ${subject}`);
    if (text) console.log(`[DEV EMAIL TEXT] ${text}`);
    return { sent: true, mode: "dev-console" };
  }
  const info = await transporter.sendMail({
    from: `"internsurf" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    text,
    html,
  });
  return { sent: true, messageId: info.messageId, mode: "smtp" };
}

module.exports = { sendEmail };
