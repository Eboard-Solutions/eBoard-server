import { baseTemplate } from './base.template';

export const accountActivationTemplate = (data: {
  firstName: string;
  orgName: string;
  activationLink: string;
}) =>
  baseTemplate(
    `
    <h2>Welcome to eBoard, ${data.firstName}!</h2>
    <p>You've been invited to join <span class="highlight">${data.orgName || 'your organisation'}</span> on eBoard.</p>
    <p>To activate your account and set your password, click the button below:</p>
    <div style="text-align: center;">
      <a href="${data.activationLink}" class="btn">Activate Account</a>
    </div>
    <hr class="divider">
    <p style="font-size: 13px; color: #888;">If you didn't expect this invitation, you can safely ignore this email.</p>
  `,
    'Activate your eBoard account',
  );

export const passwordResetTemplate = (data: {
  firstName: string;
  resetLink: string;
}) =>
  baseTemplate(
    `
    <h2>Password Reset Request</h2>
    <p>Hello ${data.firstName},</p>
    <p>We received a request to reset your password. Click the button below to proceed:</p>
    <div style="text-align: center;">
      <a href="${data.resetLink}" class="btn">Reset Password</a>
    </div>
    <div class="info-box">
      <p><strong>Important:</strong> This link expires in <span class="highlight">1 hour</span>.</p>
      <p>If you didn't request this, please ignore this email. Your password will remain unchanged.</p>
    </div>
  `,
    'Reset your eBoard password',
  );

export const passwordChangedTemplate = (data: { firstName: string }) =>
  baseTemplate(
    `
    <h2>Password Changed Successfully</h2>
    <p>Hello ${data.firstName},</p>
    <p>Your eBoard account password has been changed successfully.</p>
    <div class="info-box">
      <p><strong>Didn't make this change?</strong> If you didn't change your password, please contact your administrator immediately or reset your password.</p>
    </div>
  `,
    'Your eBoard password was changed',
  );

export const welcomeTemplate = (data: {
  firstName: string;
  orgName: string;
  orgCode: string;
}) =>
  baseTemplate(
    `
    <h2>Welcome to eBoard!</h2>
    <p>Hello ${data.firstName},</p>
    <p>Your organisation <span class="highlight">${data.orgName}</span> has been approved and is ready to use.</p>
    <div class="info-box">
      <p><strong>Organisation Code:</strong></p>
      <p class="code">${data.orgCode}</p>
      <p style="font-size: 13px;">Share this code with your team members so they can join your organisation.</p>
    </div>
    <div style="text-align: center;">
      <a href="${process.env.FRONTEND_URL || 'http://localhost:4200'}auth/signin" class="btn">Go to Dashboard</a>
    </div>
  `,
    'Your eBoard organisation is ready',
  );
