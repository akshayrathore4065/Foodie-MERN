const nodemailer = require('nodemailer');

const CLIENT_URL = () => (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim();

function createTransporter() {
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;
  if (!user || !pass) return null;

  return nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildFoodieEmail({ badge, title, greeting, bodyHtml, ctaText, ctaUrl, footerNote }) {
  const button = ctaText && ctaUrl
    ? `<div style="margin:26px 0 8px;">
        <a href="${ctaUrl}" style="display:inline-block;background:linear-gradient(135deg,#ff4d2e,#ff8a3d);color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:13px 26px;border-radius:10px;">
          ${escapeHtml(ctaText)}
        </a>
      </div>`
    : '';

  return `<!doctype html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#faf7f5;font-family:system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1f2330;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#faf7f5;padding:32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background:#ffffff;border:1px solid #eee3dc;border-radius:18px;overflow:hidden;">
          <tr>
            <td style="background:linear-gradient(135deg,#ff4d2e,#ff8a3d);padding:28px 30px;color:#ffffff;">
              <div style="font-size:24px;font-weight:800;letter-spacing:-0.3px;">🍽️ Foodie</div>
              <div style="margin-top:6px;font-size:14px;opacity:0.95;">Delicious food from your favourite local restaurants</div>
              ${badge ? `<div style="display:inline-block;margin-top:14px;background:rgba(255,255,255,0.2);padding:5px 12px;border-radius:999px;font-size:12px;font-weight:700;">${escapeHtml(badge)}</div>` : ''}
            </td>
          </tr>
          <tr>
            <td style="padding:30px;">
              <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;color:#1f2330;">${escapeHtml(title)}</h1>
              <p style="margin:0 0 14px;font-size:15px;font-weight:600;color:#1f2330;">${escapeHtml(greeting)}</p>
              <div style="font-size:15px;line-height:1.65;color:#374151;">${bodyHtml}</div>
              ${button}
              <hr style="border:0;border-top:1px dashed #eee3dc;margin:26px 0 18px;" />
              <p style="margin:0 0 8px;font-size:12.5px;line-height:1.5;color:#6b7280;">${escapeHtml(footerNote)}</p>
              <p style="margin:0;font-size:12px;color:#9ca3af;">Foodie · 12, MG Road, Bengaluru · support@foodie.example</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// Log SMTP failure details WITHOUT secrets: stage, error code, SMTP response.
function logMailFailure(stage, err) {
  console.error(`Nodemailer ${stage} error:`, {
    message: err.message,
    code: err.code,
    responseCode: err.responseCode,
    command: err.command,
  });
}

async function sendViaGmail({ to, subject, html }) {
  const transporter = createTransporter();
  if (!transporter) {
    return { sent: false, reason: 'EMAIL_USER or EMAIL_PASS is not configured' };
  }
  try {
    // Stage 1: verify SMTP connectivity (connect + EHLO/AUTH handshake)
    await transporter.verify().catch((err) => {
      logMailFailure('verify (SMTP connect/auth)', err);
      throw err;
    });
    // Stage 2: send
    const info = await transporter.sendMail({
      from: `"Foodie" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });
    return { sent: true, provider: 'gmail', messageId: info.messageId };
  } catch (err) {
    logMailFailure('send', err);
    return { sent: false, provider: 'gmail', reason: err.message };
  }
}

async function sendViaResend({ to, subject, html }) {
  const apiKey = process.env.RESEND_API_KEY;
  // EMAIL_USER is a Gmail address — Resend rejects unverified gmail.com senders
  // with 403. Default to Resend's test sender; set EMAIL_FROM to a verified
  // domain address for real delivery to all recipients.
  const from = process.env.EMAIL_FROM || 'onboarding@resend.dev';
  if (!apiKey) {
    return { sent: false, reason: 'RESEND_API_KEY is not configured' };
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `Foodie <${from}>`,
        to,
        subject,
        html,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(`Resend API ${res.status}: ${data.message || res.statusText}`);
      err.code = `RESEND_${res.status}`;
      if (res.status === 403) {
        err.hint = 'Sender domain not verified in Resend. Set EMAIL_FROM to a verified domain address, or leave it unset to use onboarding@resend.dev (test mode: delivers only to your Resend account email).';
      }
      throw err;
    }
    return { sent: true, provider: 'resend', id: data.id };
  } catch (err) {
    console.error('Resend send error:', { message: err.message, code: err.code, hint: err.hint });
    return { sent: false, provider: 'resend', reason: err.message };
  }
}

async function sendMail({ to, subject, html }) {
  // Resend (HTTPS API) is the primary provider when configured — it works on
  // hosts like Render where outbound SMTP ports are unreliable.
  if (process.env.RESEND_API_KEY) {
    const result = await sendViaResend({ to, subject, html });
    if (result.sent) return result;
    console.error('Resend failed, falling back to Gmail SMTP:', result.reason);
    // Fall through to Gmail as optional fallback
  }
  return sendViaGmail({ to, subject, html });
}

async function sendWelcomeEmail({ to, name }) {
  const safeName = escapeHtml(name || 'Foodie');
  const siteUrl = 'https://foodie-mern.vercel.app';

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Welcome to Foodie</title>
</head>
<body style="margin:0;padding:0;background:#fff4f0;font-family:system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#fff4f0;padding:32px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 8px 30px rgba(255,77,46,0.12);">

  <!-- Header -->
  <tr>
    <td align="center" style="background:linear-gradient(135deg,#ff1744 0%,#ff4d2e 45%,#ff8a3d 100%);padding:38px 24px 30px;">
      <div style="font-size:34px;line-height:1;">🍔 🍕 🍜 🍩</div>
      <div style="margin-top:10px;font-size:30px;font-weight:800;color:#ffffff;letter-spacing:-0.5px;">Foodie</div>
      <div style="margin-top:6px;font-size:13px;color:rgba(255,255,255,0.9);">Delicious food from your favourite local restaurants</div>
    </td>
  </tr>

  <!-- Body -->
  <tr>
    <td style="padding:32px 30px 8px;">
      <h1 style="margin:0 0 8px;font-size:26px;line-height:1.25;color:#1f2330;">Welcome to Foodie! 🍕</h1>
      <p style="margin:0 0 14px;font-size:16px;font-weight:700;color:#ff4d2e;">Hey ${safeName}!</p>
      <p style="margin:0 0 20px;font-size:15px;line-height:1.65;color:#4b5563;">
        We're excited to have you here! Your next delicious experience is just one click away.
      </p>
    </td>
  </tr>

  <!-- Food banner -->
  <tr>
    <td align="center" style="padding:0 30px 8px;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:linear-gradient(135deg,#fff3ef,#ffe9e0);border:1px solid #ffd9cf;border-radius:14px;">
        <tr>
          <td align="center" style="padding:22px 16px;">
            <div style="font-size:44px;line-height:1.1;">🍔&nbsp;&nbsp;🍕&nbsp;&nbsp;🍣&nbsp;&nbsp;🍰</div>
            <div style="margin-top:8px;font-size:14px;font-weight:700;color:#ff4d2e;">Thousands of dishes. One tap away.</div>
          </td>
        </tr>
      </table>
    </td>
  </tr>

  <!-- Feature cards -->
  <tr>
    <td style="padding:18px 30px 8px;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
        <tr>
          <td width="33%" valign="top" style="padding:6px 4px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#fff8f5;border:1px solid #ffe0d4;border-radius:12px;">
              <tr><td align="center" style="padding:16px 8px;">
                <div style="font-size:26px;">🍔</div>
                <div style="margin-top:6px;font-size:12.5px;font-weight:700;color:#1f2330;line-height:1.35;">Discover Amazing<br>Restaurants</div>
              </td></tr>
            </table>
          </td>
          <td width="33%" valign="top" style="padding:6px 4px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#fff8f5;border:1px solid #ffe0d4;border-radius:12px;">
              <tr><td align="center" style="padding:16px 8px;">
                <div style="font-size:26px;">🍕</div>
                <div style="margin-top:6px;font-size:12.5px;font-weight:700;color:#1f2330;line-height:1.35;">Order Your<br>Favourite Food</div>
              </td></tr>
            </table>
          </td>
          <td width="33%" valign="top" style="padding:6px 4px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#fff8f5;border:1px solid #ffe0d4;border-radius:12px;">
              <tr><td align="center" style="padding:16px 8px;">
                <div style="font-size:26px;">🚀</div>
                <div style="margin-top:6px;font-size:12.5px;font-weight:700;color:#1f2330;line-height:1.35;">Enjoy Delicious Food<br>at Your Doorstep</div>
              </td></tr>
            </table>
          </td>
        </tr>
      </table>
    </td>
  </tr>

  <!-- Offer note -->
  <tr>
    <td style="padding:16px 30px 4px;">
      <div style="background:#fff3ef;border:1px solid #ffd9cf;border-radius:12px;padding:14px 16px;font-size:13.5px;line-height:1.55;color:#374151;">
        🎁 <b style="color:#ff4d2e;">First-order offer:</b> Use code <b>WELCOME50</b> at checkout for 50% off up to ₹100 (orders ₹149+).
      </div>
    </td>
  </tr>

  <!-- CTA -->
  <tr>
    <td align="center" style="padding:24px 30px 30px;">
      <a href="${siteUrl}" style="display:inline-block;background:linear-gradient(135deg,#ff1744,#ff4d2e);color:#ffffff;text-decoration:none;font-weight:800;font-size:15px;letter-spacing:0.5px;padding:16px 44px;border-radius:999px;">
        EXPLORE FOODIE
      </a>
      <p style="margin:14px 0 0;font-size:12.5px;color:#9ca3af;">or copy this link: <a href="${siteUrl}" style="color:#ff4d2e;word-break:break-all;">${siteUrl}</a></p>
    </td>
  </tr>

  <!-- Footer -->
  <tr>
    <td align="center" style="background:#fff8f5;border-top:1px solid #ffe0d4;padding:24px 30px;">
      <p style="margin:0 0 6px;font-size:13px;color:#4b5563;">Made with ❤️ by the Foodie Team</p>
      <p style="margin:0 0 10px;font-size:13px;color:#4b5563;">Thank you for choosing Foodie!</p>
      <p style="margin:0;font-size:11.5px;color:#9ca3af;">You received this welcome email because you created a Foodie account.</p>
    </td>
  </tr>

</table>
</td></tr>
</table>
</body>
</html>`;

  return sendMail({ to, subject: 'Welcome to Foodie! Your delicious journey starts now 🍕', html });
}

async function sendLoginNotificationEmail({ to, name }) {
  const safeName = name || 'Foodie';
  const html = buildFoodieEmail({
    badge: '🔐 Account Activity',
    title: 'New sign-in to your Foodie account',
    greeting: `Hi ${safeName},`,
    bodyHtml: `
      <p style="margin:0 0 12px;">We noticed a new sign-in to your Foodie account.</p>
      <p style="margin:0 0 12px;"><b>Time:</b> ${escapeHtml(new Date().toUTCString())}</p>
      <p style="margin:0;">If this was you, you are all set and ready to order!</p>
    `,
    ctaText: 'Open Foodie',
    ctaUrl: CLIENT_URL(),
    footerNote: 'If you did not sign in, we recommend resetting your password right away.',
  });
  return sendMail({ to, subject: 'New sign-in to your Foodie account', html });
}

async function sendAuthEmail({ to, name, isNewUser }) {
  return isNewUser
    ? sendWelcomeEmail({ to, name })
    : sendLoginNotificationEmail({ to, name });
}

async function sendPasswordResetEmail({ to, name, resetUrl }) {
  const safeName = name || 'Foodie';
  const html = buildFoodieEmail({
    badge: '🔑 Password Reset',
    title: 'Reset your Foodie password',
    greeting: `Hi ${safeName},`,
    bodyHtml: `
      <p style="margin:0 0 12px;">We received a request to reset the password for your Foodie account.</p>
      <p style="margin:0 0 12px;">Click the button below to choose a new password. This link expires in <b>15 minutes</b> and can only be used once.</p>
      <p style="margin:0;font-size:13px;color:#6b7280;">If the button does not work, copy and paste this link into your browser:<br><span style="word-break:break-all;color:#ff4d2e;">${escapeHtml(resetUrl)}</span></p>
    `,
    ctaText: 'Reset Password',
    ctaUrl: resetUrl,
    footerNote: 'If you did not request a password reset, you can safely ignore this email.',
  });
  return sendMail({ to, subject: 'Reset your Foodie password', html });
}

async function sendOrderConfirmationEmail({ to, name, order }) {
  const safeName = name || 'Foodie';
  const shortId = String(order._id).slice(-6).toUpperCase();
  const itemsRows = (order.items || [])
    .map((item) => `
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #f3ece7;">${item.qty} × <b>${escapeHtml(item.name)}</b>${item.options?.length ? `<br><span style="font-size:12px;color:#6b7280;">${escapeHtml(item.options.join(', '))}</span>` : ''}</td>
        <td align="right" style="padding:8px 0;border-bottom:1px solid #f3ece7;font-weight:600;">₹${item.price * item.qty}</td>
      </tr>
    `)
    .join('');

  const html = buildFoodieEmail({
    badge: `🧾 Order #${shortId}`,
    title: 'Order confirmed!',
    greeting: `Hi ${safeName},`,
    bodyHtml: `
      <p style="margin:0 0 14px;">Your order from <b>${escapeHtml(order.restaurantName)}</b> has been placed and is being prepared.</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:14px 0;font-size:14px;">
        ${itemsRows}
        ${order.discount > 0 ? `<tr><td style="padding:8px 0;color:#16a34a;">Discount ${order.coupon ? `(${escapeHtml(order.coupon)})` : ''}</td><td align="right" style="padding:8px 0;color:#16a34a;">−₹${order.discount}</td></tr>` : ''}
        <tr><td style="padding:8px 0;color:#6b7280;">Delivery + Taxes</td><td align="right" style="padding:8px 0;color:#6b7280;">₹${(order.deliveryFee || 0) + (order.tax || 0)}</td></tr>
        <tr><td style="padding:10px 0;font-size:16px;font-weight:800;">Total (${escapeHtml((order.payment || 'N/A').toUpperCase())})</td><td align="right" style="padding:10px 0;font-size:16px;font-weight:800;color:#ff4d2e;">₹${order.total}</td></tr>
      </table>
      ${order.address ? `<p style="margin:12px 0 0;font-size:13px;color:#6b7280;"><b>Delivery address:</b> ${escapeHtml(order.address.name)}, ${escapeHtml(order.address.line)}, ${escapeHtml(order.address.city)} ${escapeHtml(order.address.pincode)}</p>` : ''}
    `,
    ctaText: 'Track Your Order',
    ctaUrl: `${CLIENT_URL()}/checkout?order=${order._id}`,
    footerNote: 'Thank you for ordering with Foodie!',
  });

  return sendMail({ to, subject: `Order #${shortId} confirmed from ${order.restaurantName} 🍽️`, html });
}

module.exports = {
  sendWelcomeEmail,
  sendLoginNotificationEmail,
  sendAuthEmail,
  sendPasswordResetEmail,
  sendOrderConfirmationEmail,
};
