import { baseTemplate } from './base.template';

export const accountActivationTemplate = (data: {
  firstName: string;
  orgName: string;
  activationLink: string;
}) =>
  baseTemplate(
    `
    <h2>Welcome to eBoard, ${data.firstName}! 🎉</h2>
    <p>You've been invited to join <span class="highlight">${data.orgName || 'your organisation'}</span> on eBoard – the modern board management platform.</p>
    
    <div class="feature-section">
      <h3>Get started in 3 simple steps:</h3>
      <ol style="padding-left: 20px; color: #475569;">
        <li style="margin: 10px 0;">Click the button below to activate your account</li>
        <li style="margin: 10px 0;">Create a secure password</li>
        <li style="margin: 10px 0;">Start collaborating with your team</li>
      </ol>
    </div>

    <div style="text-align: center;">
      <a href="${data.activationLink}" class="btn">Activate My Account</a>
    </div>

    <div class="info-box">
      <p><strong>Need help?</strong> If you have any questions or the link doesn't work, please contact your administrator or reply to this email.</p>
    </div>

    <hr class="divider">
    <p style="font-size: 13px; color: #888; margin: 16px 0;">
      <strong>Didn't expect this invitation?</strong> If you believe this was sent in error, you can safely ignore this email.
    </p>
  `,
    'Complete your eBoard account activation',
  );

export const passwordResetTemplate = (data: {
  firstName: string;
  resetLink: string;
}) =>
  baseTemplate(
    `
    <h2>Reset Your eBoard Password</h2>
    <p>Hello ${data.firstName},</p>
    <p>We received a request to reset your password. Click the button below to create a new password:</p>

    <div style="text-align: center;">
      <a href="${data.resetLink}" class="btn">Reset Password</a>
    </div>

    <div class="info-box">
      <p>🔒 <strong>Security Notice:</strong></p>
      <ul style="margin: 10px 0; padding-left: 20px;">
        <li>This link expires in <span class="highlight">1 hour</span></li>
        <li>For your security, never share this link with anyone</li>
        <li>If you didn't request this, your password remains unchanged</li>
      </ul>
    </div>

    <p style="color: #64748b; font-size: 14px; margin-top: 20px;">
      <strong>Still having trouble?</strong> Copy and paste this link in your browser:<br>
      <span style="word-break: break-all; background: #f1f5f9; padding: 8px 12px; border-radius: 6px; display: inline-block; margin-top: 8px; font-size: 12px; font-family: monospace;">
        ${data.resetLink}
      </span>
    </p>
  `,
    'Reset your eBoard password – Link expires in 1 hour',
  );

export const passwordChangedTemplate = (data: { firstName: string }) =>
  baseTemplate(
    `
    <h2>Password Changed Successfully ✓</h2>
    <p>Hello ${data.firstName},</p>
    <p>Your eBoard account password has been successfully updated.</p>

    <div class="info-box" style="background: #dcfce7; border-left-color: #22c55e;">
      <p style="margin: 0; color: #166534;">
        ✓ <strong>Your account is now secured with your new password.</strong>
      </p>
    </div>

    <div class="feature-section" style="margin: 24px 0;">
      <h3>What's next?</h3>
      <p style="margin: 12px 0;">You can now log back into your eBoard account using your new password.</p>
    </div>

    <div class="info-box">
      <p><strong>For your security:</strong></p>
      <ul style="margin: 10px 0; padding-left: 20px; font-size: 14px;">
        <li>If you didn't make this change, reset your password immediately</li>
        <li>Never share your password with anyone</li>
        <li>Always log in from a secure, trusted device</li>
      </ul>
    </div>

    <hr class="divider">
    <p style="font-size: 12px; color: #888;">
      If you believe your account has been compromised, please contact your administrator immediately.
    </p>
  `,
    'Your eBoard password has been changed',
  );

export const welcomeTemplate = (data: {
  firstName: string;
  orgName: string;
  orgCode: string;
  loginLink: string;
}) =>
  baseTemplate(
   `
    <h2>Welcome to eBoard, ${data.firstName}! 🚀</h2>
    <p>Great news! Your organisation <span class="highlight">${data.orgName}</span> has been approved and is ready to use.</p>

    <div class="feature-section" style="background: #eff6ff; border-left: 4px solid #3b82f6; padding: 16px; border-radius: 0 12px 12px 0; margin: 20px 0;">
      <h3 style="color: #1e40af; margin-top: 0;">Your Organisation Code</h3>
      <p class="code" style="text-align: center; margin: 12px 0;">${data.orgCode}</p>
      <p style="font-size: 13px; color: #1e40af; text-align: center; margin: 0;">
        📋 Share this code with your team members so they can join your organisation
      </p>
    </div>

    <div class="feature-section">
      <h3>You're all set! Here's what you can do now:</h3>
      <ul style="padding-left: 20px; color: #475569;">
        <li style="margin: 10px 0;">📊 Set up your board structure</li>
        <li style="margin: 10px 0;">👥 Invite team members using the organisation code</li>
        <li style="margin: 10px 0;">📅 Schedule your first meeting</li>
        <li style="margin: 10px 0;">📄 Upload documents and resources</li>
      </ul>
    </div>

    <div style="text-align: center;">
      <a href="${data.loginLink}" class="btn">Go to Dashboard</a>
    </div>

    <div class="info-box">
      <p><strong>Need help getting started?</strong> Check out our documentation or contact support – we're here to help!</p>
    </div>
  `,
    'Your eBoard organisation is ready – Get started now!',
  );

