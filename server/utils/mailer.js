import nodemailer from 'nodemailer';

// Placeholder SMTP configuration (using Ethereal email testing service)
const transporter = nodemailer.createTransport({
  host: 'smtp.ethereal.email',
  port: 587,
  secure: false,
  auth: {
    user: 'placeholder@ethereal.email',
    pass: 'placeholderPassword',
  },
});

/**
 * Send a notification email stub
 * @param {string} to 
 * @param {string} subject 
 * @param {string} text 
 */
export const sendEmailStub = async (to, subject, text) => {
  console.log(`\n==================================================`);
  console.log(`[EMAIL STUB TRIGGERED]`);
  console.log(`To: ${to}`);
  console.log(`Subject: ${subject}`);
  console.log(`Message: ${text}`);
  console.log(`==================================================\n`);

  try {
    await transporter.sendMail({
      from: '"Betopia Portal Services" <portal@betopia.io>',
      to,
      subject,
      text,
    });
    console.log(`[EMAIL STUB] Attempted SMTP transmission successfully.`);
  } catch (error) {
    // Silently capture SMTP transport failures for dev environments
    console.log(`[EMAIL STUB] SMTP transport skipped (Ethereal fake account placeholder).`);
  }
};
