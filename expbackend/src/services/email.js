const nodemailer = require('nodemailer');

/**
 * Email service — always creates a fresh transporter so Vercel serverless
 * env vars are read at invocation time, not at cold-start module load.
 */
function createTransporter() {
  const user = process.env.EMAIL_HOST_USER || '';
  const pass = process.env.EMAIL_HOST_PASSWORD || '';

  if (user && !user.startsWith('your-') && pass) {
    return nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: { user, pass },
    });
  }

  // Development / misconfigured — log to console instead of crashing
  return {
    sendMail: async (opts) => {
      console.log('\n[EMAIL - CONSOLE BACKEND]');
      console.log('To:', opts.to);
      console.log('Subject:', opts.subject);
      console.log('Body:', opts.text);
      console.log('---');
      return { messageId: 'console' };
    },
  };
}

async function sendEmail({ to, subject, text, html }) {
  const transporter = createTransporter();
  const from = process.env.DEFAULT_FROM_EMAIL
    || process.env.EMAIL_HOST_USER
    || 'noreply@ercms.local';
  try {
    await transporter.sendMail({ from, to, subject, text, html });
  } catch (err) {
    console.error('[EMAIL ERROR]', err.message);
  }
}

module.exports = { sendEmail };
