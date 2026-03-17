import { baseTemplate } from './base.template';

export const orgPendingApprovalTemplate = (data: {
  superAdminName: string;
  orgName: string;
  adminName: string;
  adminEmail: string;
}) =>
  baseTemplate(
    `
    <h2>New Organisation Registration</h2>
    <p>Hello ${data.superAdminName},</p>
    <p>A new organisation has been submitted for approval:</p>
    <div class="info-box">
      <p><strong>Organisation:</strong> ${data.orgName}</p>
      <p><strong>Registered by:</strong> ${data.adminName}</p>
      <p><strong>Email:</strong> ${data.adminEmail}</p>
    </div>
    <div style="text-align: center;">
      <a href="${process.env.FRONTEND_URL || 'http://localhost:4200'}/admin/organisations" class="btn">Review Registration</a>
    </div>
  `,
    `New organisation registration: ${data.orgName}`,
  );

export const orgApprovedTemplate = (data: {
  adminName: string;
  orgName: string;
  orgCode: string;
}) =>
  baseTemplate(
    `
    <h2>Organisation Approved!</h2>
    <p>Hello ${data.adminName},</p>
    <p>Great news! Your organisation <span class="highlight">${data.orgName}</span> has been approved.</p>
    <div class="info-box">
      <p><strong>Organisation Code:</strong></p>
      <p class="code">${data.orgCode}</p>
      <p style="font-size: 13px;">Use this code to invite team members to your organisation.</p>
    </div>
    <div style="text-align: center;">
      <a href="${process.env.FRONTEND_URL || 'http://localhost:4200'}/auth/signin" class="btn">Get Started</a>
    </div>
  `,
    `Organisation ${data.orgName} approved`,
  );

export const orgRejectedTemplate = (data: {
  adminName: string;
  orgName: string;
  rejectionReason?: string;
}) =>
  baseTemplate(
    `
    <h2>Organisation Registration Update</h2>
    <p>Hello ${data.adminName},</p>
    <p>We regret to inform you that your organisation registration for <span class="highlight">${data.orgName}</span> has not been approved.</p>
    <div class="info-box">
      <p><strong>Reason:</strong> ${data.rejectionReason || 'No reason provided'}</p>
    </div>
    <p>If you believe this was a mistake, please contact support or re-register with the corrected information.</p>
  `,
    `Organisation ${data.orgName} registration update`,
  );

export const userOnboardingTemplate = (data: {
  firstName: string;
  email: string;
  tempPassword: string;
  orgName: string;
  orgCode: string;
  loginLink: string;
}) =>
  baseTemplate(
    `
    <h2>Welcome to eBoard!</h2>
    <p>Hello ${data.firstName},</p>
    <p>Your account has been created for <span class="highlight">${data.orgName}</span>.</p>
    <div class="info-box">
      <p><strong>Email:</strong> ${data.email}</p>
      <p><strong>Temporary Password:</strong></p>
      <p class="code">${data.tempPassword}</p>
      <p><strong>Organisation Code:</strong></p>
      <p class="code">${data.orgCode}</p>
      <p style="font-size: 13px; color: #d32f2f;"><strong>You will be required to change this password on first login.</strong></p>

    </div>
    <div style="text-align: center;">
      <a href="${data.loginLink}" class="btn">Login to eBoard</a>
    </div>
  `,
    'Your eBoard account has been created',
  );
