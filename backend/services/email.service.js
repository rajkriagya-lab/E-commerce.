import nodemailer from "nodemailer";

let transport;
const getTransport = () => {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) {
    const error = new Error("Email delivery is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS.");
    error.status = 503;
    throw error;
  }
  if (!transport) transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  return transport;
};

export const sendTransactionalEmail = async ({ to, subject, text }) => {
  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  await getTransport().sendMail({ from, to, subject, text });
};