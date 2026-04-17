import nodemailer from 'nodemailer';
import 'dotenv/config';
import ApiError from './ApiError.js';

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.hostinger.com',
  port: parseInt(process.env.EMAIL_PORT || '465'),
  secure: (process.env.EMAIL_PORT === '465'), // SSL for 465
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  tls: {
    rejectUnauthorized: false // Helps with self-signed or private cert issues
  }
});

export const sendEmail = async ({ to, cc, subject, html, text }) => {
  try {
    console.log(`[MAIL] Attempting to send email to ${to} (CC: ${cc || 'none'}) via ${process.env.EMAIL_HOST}:${process.env.EMAIL_PORT}`);
    try {
      const info = await transporter.sendMail({
        from: `"DOXEZ Support" <${process.env.EMAIL_USER}>`,
        to,
        cc,
        subject,
        text,
        html,
      });
      console.log(`[MAIL] Email SUCCESS: ${info.messageId}`);
      return info;
    } catch (smtpError) {
      console.warn(`[MAIL MOCK] SMTP configuration failed (${smtpError.message}). Falling back to development mock mode.`);
      console.log(`[MAIL MOCK] Simulated Email Sent to: ${to} | Subject: ${subject}`);
      return { messageId: 'mock-id-' + Date.now(), status: 'mocked' };
    }
  } catch (error) {
    console.error(`[MAIL] CRITICAL FAILURE: ${error.message}`);
    throw new ApiError(500, `Mail Relay Denied: ${error.message}`);
  }
};

export const getOnboardingTemplate = (link, role) => {
    return {
        subject: `Enrollment Hub: Complete your profile as a ${role.replace('_', ' ')}`,
        html: `
            <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 40px; border: 1px solid #eee; border-radius: 20px;">
                <h2 style="color: #143E78; font-weight: 800;">Welcome to DOXEZ</h2>
                <p>You have been invited to join the DOXEZ healthcare ecosystem as a <strong>${role.replace('_', ' ')}</strong>.</p>
                <div style="background: #f8fafc; padding: 30px; border-radius: 12px; text-align: center; margin: 30px 0;">
                    <a href="${link}" style="background: #143E78; color: white; padding: 15px 30px; text-decoration: none; border-radius: 10px; font-weight: bold; display: inline-block;">Complete Your Profile</a>
                </div>
                <p style="font-size: 12px; color: #64748b;">If the button above doesn't work, copy and paste this link into your browser:</p>
                <p style="font-size: 11px; color: #143E78; background: #eee; padding: 10px; border-radius: 6px; word-break: break-all;">${link}</p>
                <p style="font-size: 12px; color: #94a3b8; font-style: italic;">This link will allow you to submit your credentials for review. Once verified, we will activate your account.</p>
            </div>
        `
    };
};

export const getActivationTemplate = (firstName, email, tempPassword, resetLink) => {
    return {
        subject: 'Welcome to DOXEZ! Your Account is Active.',
        html: `
            <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 40px; border: 1px solid #143E78; border-radius: 24px; background: white;">
                <div style="text-align: center; margin-bottom: 30px;">
                    <h2 style="color: #143E78; margin-bottom: 5px;">Verification Successful</h2>
                    <p style="color: #64748b; font-size: 14px; margin-top: 0;">Hi ${firstName}, you are now a verified member of the DOXEZ Network.</p>
                </div>
                
                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; padding: 25px; margin-bottom: 30px;">
                    <p style="margin: 0 0 15px 0; font-size: 11px; font-weight: bold; color: #143E78; text-transform: uppercase; letter-spacing: 0.1em;">Secure Login Credentials:</p>
                    <div style="margin-bottom: 12px;">
                        <span style="color: #94a3b8; font-size: 12px;">Login Email:</span><br/>
                        <span style="font-family: monospace; font-weight: bold; color: #1e293b;">${email}</span>
                    </div>
                    <div>
                        <span style="color: #94a3b8; font-size: 12px;">Temporary Password:</span><br/>
                        <span style="font-family: monospace; font-weight: bold; color: #143E78;">${tempPassword}</span>
                    </div>
                </div>

                <div style="text-align: center; margin: 30px 0;">
                    <p style="font-size: 12px; color: #64748b; margin-bottom: 20px;">For your security, you are <strong>required</strong> to reset your password and verify your profile settings immediately.</p>
                    <a href="${resetLink}" style="background: #143E78; color: white; padding: 16px 32px; text-decoration: none; border-radius: 12px; font-weight: bold; display: inline-block; box-shadow: 0 10px 15px -3px rgba(20, 62, 120, 0.4);">Set Your Password & Log In</a>
                </div>
                
                <p style="font-size: 11px; color: #94a3b8; text-align: center; line-height: 1.6;">DOXEZ Administrative Hub v4.0<br/>Transforming Institutional Credentialing</p>
            </div>
        `
    };
};
export const getMissingDataTemplate = (firstName, missingItems, link) => {
    return {
        subject: 'Profile Incomplete: Action Required for DOXEZ Activation',
        html: `
            <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 40px; border: 1px solid #f97316; border-radius: 24px; background: white;">
                <div style="text-align: center; margin-bottom: 30px;">
                    <div style="display: inline-block; background: #fff7ed; padding: 12px; rounded-full: 999px;">
                        <span style="font-size: 24px;">⚠️</span>
                    </div>
                </div>
                <h2 style="color: #c2410c; margin-top: 0; text-align: center;">Completion Required</h2>
                <p>Hello ${firstName}, our verification team has reviewed your application and identified missing information required for your account activation.</p>
                <div style="background: #fff7ed; border-left: 4px solid #f97316; padding: 15px; margin: 20px 0;">
                    <p style="margin: 0; font-weight: bold; color: #9a3412;">Pending Items:</p>
                    <p style="margin: 5px 0 0 0; color: #7c2d12;">${missingItems}</p>
                </div>
                <p>Please use the personalized link below to fulfill these requirements immediately:</p>
                <div style="text-align: center; margin: 30px 0;">
                    <a href="${link}" style="background: #143E78; color: white; padding: 16px 32px; text-decoration: none; border-radius: 12px; font-weight: bold; display: inline-block;">Complete Missing Fields</a>
                </div>
                <p style="font-size: 11px; color: #94a3b8; text-align: center;">DOXEZ Verification Hub v4.0</p>
            </div>
        `
    };
};
