import nodemailer from "nodemailer";
import { env } from "./env.js";

let transporter = null;

if (env.smtpHost && env.smtpUser && env.smtpPass) {
  transporter = nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpPort === 465,
    auth: {
      user: env.smtpUser,
      pass: env.smtpPass,
    },
  });
}

export async function sendEmail({ to, subject, html, text }) {
  if (!transporter) {
    return { delivered: false, reason: "SMTP not configured" };
  }
  const info = await transporter.sendMail({
    from: env.emailFrom,
    to,
    subject,
    text,
    html,
  });
  return { delivered: true, messageId: info.messageId };
}
