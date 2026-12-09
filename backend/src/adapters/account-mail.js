import nodemailer from 'nodemailer';

const messages = {
  registration: {
    path: '/verify-email',
    subject: 'Verify your FixItNow email',
    action: 'verify your email address',
  },
  reset: {
    path: '/reset-password',
    subject: 'Reset your FixItNow password',
    action: 'reset your password',
  },
  email_change: {
    path: '/confirm-email-change',
    subject: 'Confirm your FixItNow email change',
    action: 'confirm your new email address',
  },
};

export function createAccountMail(smtp, appOrigin) {
  const transport = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.security === 'tls',
    requireTLS: smtp.security === 'starttls',
    ignoreTLS: smtp.security === 'local',
    ...(smtp.user && { auth: { user: smtp.user, pass: smtp.pass } }),
    connectionTimeout: 4000,
    greetingTimeout: 4000,
    socketTimeout: 8000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });

  return ({ purpose, recipient, token }) => {
    const template = messages[purpose];
    const link = new URL(template.path, appOrigin);
    link.hash = new URLSearchParams({ token }).toString();
    return transport.sendMail({
      from: smtp.from,
      to: recipient,
      subject: template.subject,
      text: `Use this link to ${template.action}:\n\n${link.href}\n\nIf you did not request this, you can ignore this email.`,
    });
  };
}
