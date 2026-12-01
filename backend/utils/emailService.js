const nodemailer = require('nodemailer');

const isSmtpConfigured = () => {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS &&
      !process.env.SMTP_USER.includes('your_email') &&
      !process.env.SMTP_PASS.includes('your_gmail')
  );
};

const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

const sendEmail = async ({ to, subject, html, text }) => {
  if (!isSmtpConfigured()) {
    console.log('\n================ [EMAIL PREVIEW - SMTP NOT CONFIGURED] ================');
    console.log(`To:      ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`Body:    ${text || '(HTML email)'}`);
    console.log('=======================================================================\n');
    return { sent: false, previewLogged: true };
  }

  try {
    const transporter = createTransporter();
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || `"SmartLibrary" <${process.env.SMTP_USER}>`,
      to,
      subject,
      text,
      html,
    });
    console.log(`Email sent to ${to}: ${info.messageId}`);
    return { sent: true, messageId: info.messageId };
  } catch (error) {
    console.error(`Email sending failed for ${to}:`, error.message);
    return { sent: false, error: error.message };
  }
};

const sendWelcomeEmail = async ({
  to,
  name,
  role,
  libraryName,
  libraryCode,
  memberCode,
  tempPassword,
}) => {
  const roleLabel = role === 'staff' ? 'Librarian (Admin)' : 'Library Member (Customer)';
  const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim();

  const subject = `Welcome to ${libraryName} — Account Created Successfully!`;

  const text = [
    `Hi ${name},`,
    ``,
    `Your account has been created successfully on SmartLibrary!`,
    `Role: ${roleLabel}`,
    `Library: ${libraryName} (${libraryCode || 'LIB'})`,
    memberCode ? `Member ID: ${memberCode}` : '',
    tempPassword ? `Temporary Login Password: ${tempPassword} (Please change after login)` : '',
    ``,
    `You can log in here: ${clientUrl}/login`,
    ``,
    `Regards,`,
    `SmartLibrary Team`,
  ]
    .filter(Boolean)
    .join('\n');

  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f8fafc; padding: 24px;">
      <div style="background: linear-gradient(135deg, #312e81 0%, #4f46e5 100%); color: #ffffff; padding: 28px 24px; border-radius: 14px 14px 0 0; text-align: center;">
        <h1 style="margin: 0; font-size: 24px; letter-spacing: 0.3px;">SmartLibrary</h1>
        <p style="margin: 8px 0 0; font-size: 14px; color: #e0e7ff;">Account Created Successfully</p>
      </div>
      <div style="background: #ffffff; padding: 28px 24px; border-radius: 0 0 14px 14px; border: 1px solid #e2e8f0; border-top: none;">
        <p style="font-size: 16px; color: #0f172a; margin-top: 0;">Hi <strong>${name}</strong>,</p>
        <p style="font-size: 14px; color: #475569; line-height: 1.6;">
          Congratulations! Your account has been created successfully on <strong>SmartLibrary</strong>. You can now access all digital library features for your selected library.
        </p>
        <div style="background: #f1f5f9; border-left: 4px solid #4f46e5; padding: 14px 16px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 4px 0; font-size: 13px; color: #1e293b;"><strong>Account Role:</strong> ${roleLabel}</p>
          <p style="margin: 4px 0; font-size: 13px; color: #1e293b;"><strong>Library:</strong> ${libraryName} (${libraryCode || 'LIB'})</p>
          ${memberCode ? `<p style="margin: 4px 0; font-size: 13px; color: #1e293b;"><strong>Member ID:</strong> ${memberCode}</p>` : ''}
          ${
            tempPassword
              ? `<p style="margin: 8px 0 4px; font-size: 13px; color: #b45309;"><strong>Temporary Password:</strong> <code>${tempPassword}</code></p>`
              : ''
          }
        </div>
        <div style="text-align: center; margin: 26px 0 10px;">
          <a href="${clientUrl}/login" style="display: inline-block; background: #4f46e5; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-weight: 600; font-size: 14px;">
            Open SmartLibrary Dashboard
          </a>
        </div>
        <p style="font-size: 12px; color: #94a3b8; margin-top: 24px; text-align: center;">
          Smart Library and Book Circulation Management System
        </p>
      </div>
    </div>
  `;

  return sendEmail({ to, subject, html, text });
};

const sendBookIssueEmail = async ({ to, name, bookTitle, libraryName, dueDate }) => {
  const formattedDue = new Date(dueDate).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const subject = `Book Issued: "${bookTitle}" — ${libraryName}`;
  const text = `Hi ${name},\n\nYou have been issued "${bookTitle}" from ${libraryName}.\nDue Date: ${formattedDue}\n\nPlease return the book on or before the due date to avoid late fines.\n\nRegards,\n${libraryName}`;
  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 20px; background: #f8fafc;">
      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
        <h2 style="margin-top: 0; color: #312e81;">Book Issued Successfully</h2>
        <p style="color: #334155;">Hi <strong>${name}</strong>,</p>
        <p style="color: #475569;">The following book has been issued to your account from <strong>${libraryName}</strong>:</p>
        <div style="background: #eef2ff; padding: 14px; border-radius: 8px; margin: 16px 0;">
          <p style="margin: 4px 0;"><strong>Book Title:</strong> ${bookTitle}</p>
          <p style="margin: 4px 0;"><strong>Due Date:</strong> ${formattedDue}</p>
        </div>
        <p style="font-size: 13px; color: #64748b;">Please return it on or before the due date to avoid overdue charges.</p>
      </div>
    </div>
  `;
  return sendEmail({ to, subject, html, text });
};

module.exports = { sendEmail, sendWelcomeEmail, sendBookIssueEmail, isSmtpConfigured };
