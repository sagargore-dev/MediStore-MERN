const nodemailer = require("nodemailer");

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getConfiguredGatewayKind() {
  if (process.env.BREVO_API_KEY) return "brevo";
  if (process.env.RESEND_API_KEY) return "resend";
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) return "gmail";
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    return "smtp";
  }
  if (process.env.NODE_ENV !== "production") return "ethereal-dev";
  return null;
}

function isPasswordResetConfigured() {
  return Boolean(getConfiguredGatewayKind());
}

function buildResetEmailContent({ name, otp, resetUrl, expiresMinutes = 10 }) {
  const safeName = escapeHtml(name || "Customer");
  const safeOtp = escapeHtml(otp || "");
  const safeUrl = escapeHtml(resetUrl || "");
  const subject = otp
    ? `${otp} is your MediStore password reset OTP`
    : "Reset your MediStore password";

  const text = otp
    ? [
        `Hello ${name || "Customer"},`,
        "",
        `Your MediStore password reset OTP is: ${otp}`,
        `This OTP is valid for ${expiresMinutes} minutes.`,
        "",
        "Do not share this OTP with anyone. If you did not request a password reset, you can safely ignore this email.",
        "",
        "— MediStore Support",
      ].join("\n")
    : [
        `Hello ${name || "Customer"},`,
        "",
        "We received a request to reset your MediStore account password.",
        `Reset your password using this link (valid for ${expiresMinutes} minutes):`,
        resetUrl,
        "",
        "If you did not request a password reset, you can safely ignore this email.",
        "",
        "— MediStore Support",
      ].join("\n");

  const html = otp
    ? `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #f5fbf9; padding: 24px; border-radius: 12px;">
      <div style="background: #ffffff; padding: 28px; border-radius: 10px; border: 1px solid #d7eee8;">
        <h2 style="margin: 0 0 12px; color: #00695c;">MediStore Password Reset OTP</h2>
        <p style="color: #333; line-height: 1.5;">Hi <strong>${safeName}</strong>,</p>
        <p style="color: #444; line-height: 1.5;">
          Use the 6-digit One-Time Password (OTP) below to reset your MediStore password.
          This OTP expires in <strong>${expiresMinutes} minutes</strong>.
        </p>
        <div style="margin: 24px 0; text-align: center;">
          <div style="display: inline-block; background: #e0f2f1; border: 2px dashed #00897b; color: #004d40; font-family: monospace; font-size: 32px; font-weight: bold; letter-spacing: 8px; padding: 14px 28px; border-radius: 10px;">
            ${safeOtp}
          </div>
        </div>
        <p style="color: #666; font-size: 13px; line-height: 1.5;">
          Enter this OTP on the MediStore Forgot Password page to choose a new password.
          For your security, never share this OTP with anyone.
        </p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="color: #888; font-size: 12px; margin: 0;">
          If you did not request this password reset, you can safely ignore this email.
        </p>
      </div>
    </div>
  `
    : `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #f5fbf9; padding: 24px; border-radius: 12px;">
      <div style="background: #ffffff; padding: 28px; border-radius: 10px; border: 1px solid #d7eee8;">
        <h2 style="margin: 0 0 12px; color: #00695c;">MediStore Password Reset</h2>
        <p style="color: #333; line-height: 1.5;">Hi <strong>${safeName}</strong>,</p>
        <p style="color: #444; line-height: 1.5;">
          We received a request to reset your MediStore password. Click the button below to choose a new password.
          This link expires in <strong>${expiresMinutes} minutes</strong>.
        </p>
        <div style="margin: 24px 0; text-align: center;">
          <a href="${safeUrl}" style="display: inline-block; background: #00897b; color: #ffffff; text-decoration: none; font-weight: bold; padding: 12px 26px; border-radius: 8px;">
            Reset Password
          </a>
        </div>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="color: #888; font-size: 12px; margin: 0;">
          If you did not request this password reset, you can safely ignore this email.
        </p>
      </div>
    </div>
  `;

  return { subject, text, html };
}

async function sendViaBrevo({ to, subject, html, text }) {
  const fromEmail =
    process.env.MAIL_FROM_EMAIL ||
    process.env.SMTP_USER ||
    process.env.GMAIL_USER;
  if (!fromEmail) {
    throw new Error("MAIL_FROM_EMAIL must be configured when using BREVO_API_KEY");
  }
  const fromName = process.env.MAIL_FROM_NAME || "MediStore";

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "api-key": process.env.BREVO_API_KEY,
    },
    body: JSON.stringify({
      sender: { name: fromName, email: fromEmail },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Brevo API error (${response.status}): ${body.slice(0, 200)}`);
  }

  return { provider: "brevo" };
}

async function sendViaResend({ to, subject, html, text }) {
  const fromEmail = process.env.MAIL_FROM_EMAIL || "onboarding@resend.dev";
  const fromName = process.env.MAIL_FROM_NAME || "MediStore";

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: `${fromName} <${fromEmail}>`,
      to: [to],
      subject,
      html,
      text,
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Resend API error (${response.status}): ${body.slice(0, 200)}`);
  }

  return { provider: "resend" };
}

async function sendViaSmtp({ kind, to, subject, html, text }) {
  let transporter;
  let fromAddress;

  if (kind === "gmail") {
    fromAddress =
      process.env.MAIL_FROM_EMAIL ||
      `MediStore <${process.env.GMAIL_USER}>`;
    transporter = nodemailer.createTransport({
      service: "gmail",
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
    });
  } else if (kind === "smtp") {
    const port = Number(process.env.SMTP_PORT || 587);
    const secure =
      process.env.SMTP_SECURE === "true" || port === 465;
    fromAddress =
      process.env.MAIL_FROM_EMAIL ||
      `MediStore <${process.env.SMTP_USER}>`;
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  } else {
    const testAccount = await nodemailer.createTestAccount();
    fromAddress = "MediStore Dev <no-reply@medistore.local>";
    transporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
  }

  const info = await transporter.sendMail({
    from: fromAddress,
    to,
    subject,
    text,
    html,
  });

  const previewUrl =
    kind === "ethereal-dev" ? nodemailer.getTestMessageUrl(info) : null;
  if (previewUrl) {
    console.info("[Mailer Ethereal Preview URL]:", previewUrl);
  }

  return { provider: kind, messageId: info.messageId, previewUrl };
}

/**
 * Send a password reset email via the configured free gateway
 * (Brevo free API, Resend free API, Gmail App Password SMTP, generic SMTP,
 * or Ethereal sandbox in local non-production development).
 */
async function sendPasswordResetEmail({ to, name, otp, resetUrl, expiresMinutes = 10 }) {
  const kind = getConfiguredGatewayKind();
  if (!kind) {
    const err = new Error("Password reset email gateway is not configured");
    err.code = "MAILER_NOT_CONFIGURED";
    throw err;
  }

  const { subject, text, html } = buildResetEmailContent({
    name,
    otp,
    resetUrl,
    expiresMinutes,
  });

  if (kind === "brevo") {
    return sendViaBrevo({ to, subject, html, text });
  }
  if (kind === "resend") {
    return sendViaResend({ to, subject, html, text });
  }
  return sendViaSmtp({ kind, to, subject, html, text });
}

module.exports = {
  getConfiguredGatewayKind,
  isPasswordResetConfigured,
  buildResetEmailContent,
  sendPasswordResetEmail,
  escapeHtml,
};
