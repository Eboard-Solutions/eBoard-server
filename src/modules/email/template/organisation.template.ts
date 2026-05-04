import { baseTemplate } from './base.template';

export const orgPendingApprovalTemplate = (data: {
  superAdminName: string;
  orgName: string;
  adminName: string;
  adminEmail: string;
  reviewLink: string;
}) =>
  baseTemplate(
    `
    <h2>New Organisation Registration Pending Review 🏢</h2>
    <p>Hello ${data.superAdminName},</p>
    <p>A new organisation has submitted a registration request and requires your review:</p>

    <div class="feature-section" style="background: #fef3c7; border-left-color: #f59e0b;">
      <p style="color: #92400e;"><strong>🏢 Organisation:</strong> ${data.orgName}</p>
      <p style="color: #92400e;"><strong>📝 Registered by:</strong> ${data.adminName}</p>
      <p style="color: #92400e;"><strong>✉️ Email:</strong> ${data.adminEmail}</p>
    </div>

    <div style="text-align: center;">
      <a href="${data.reviewLink}" class="btn">Review Registration</a>
    </div>

    <div class="info-box">
      <p><strong>Action required:</strong> Please review the registration details and approve or reject this application.</p>
    </div>
  `,
    `Action required: New organisation registration`,
  );

export const orgApprovedTemplate = (data: {
  adminName: string;
  orgName: string;
  orgCode: string;
  loginLink: string;
}) =>
  baseTemplate(
    `
    <h2>Your Organisation Has Been Approved! 🎉</h2>
    <p>Hello ${data.adminName},</p>
    <p>Congratulations! Your organisation <span class="highlight">${data.orgName}</span> has been reviewed and approved.</p>

    <div class="feature-section" style="background: #ecfdf5; border-left-color: #10b981;">
      <p style="color: #065f46; margin: 0;"><strong>🎊 You're all set!</strong></p>
    </div>

    <div style="background: #f1f5f9; border-left: 4px solid #3b82f6; padding: 20px; margin: 20px 0; border-radius: 0 8px 8px 0;">
      <p style="color: #1e40af;"><strong>Your Organisation Code:</strong></p>
      <p class="code" style="text-align: center; margin: 12px 0;">${data.orgCode}</p>
      <p style="font-size: 13px; color: #1e40af; margin: 12px 0;">
        👥 Share this code with your team members so they can join your organisation without needing an invite.
      </p>
    </div>

    <h3 style="color: #1e40af;">What to do next:</h3>
    <ul style="padding-left: 20px; color: #475569;">
      <li style="margin: 10px 0;">Log in to configure your board settings</li>
      <li style="margin: 10px 0;">Set up user roles and permissions</li>
      <li style="margin: 10px 0;">Invite team members with the organisation code</li>
      <li style="margin: 10px 0;">Schedule your first meeting</li>
    </ul>

    <div style="text-align: center;">
      <a href="${data.loginLink}" class="btn">Get Started Now</a>
    </div>

    <div class="info-box">
      <p><strong>Need assistance?</strong> Our support team is available to help you get the most out of eBoard.</p>
    </div>
  `,
    `Your organisation has been approved!`,
  );

export const orgRejectedTemplate = (data: {
  adminName: string;
  orgName: string;
  rejectionReason?: string;
}) =>
  baseTemplate(
    `
    <h2>Registration Status Update ℹ️</h2>
    <p>Hello ${data.adminName},</p>
    <p>Thank you for your interest in eBoard. We have reviewed your organisation registration for <span class="highlight">${data.orgName}</span>.</p>

    <div class="feature-section" style="background: #fee2e2; border-left-color: #ef4444;">
      <p style="color: #7f1d1d; margin: 0;"><strong>⚠️ Status: Not Approved</strong></p>
      ${data.rejectionReason ? `
      <p style="color: #7f1d1d; margin-top: 12px;">
        <strong>Reason:</strong><br>
        ${data.rejectionReason}
      </p>
      ` : ''}
    </div>

    <h3 style="color: #1e40af;">What happens next?</h3>
    <p>You can resubmit your registration with corrected information. Please review the feedback above and:</p>
    <ol style="padding-left: 20px; color: #475569;">
      <li style="margin: 10px 0;">Address the concerns mentioned</li>
      <li style="margin: 10px 0;">Contact our support team if you need clarification</li>
      <li style="margin: 10px 0;">Resubmit your application when ready</li>
    </ol>

    <div class="info-box">
      <p><strong>Questions?</strong> Our support team is ready to help you resolve this. Reply to this email or contact us directly.</p>
    </div>
  `,
    `Organisation registration update`,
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
    <h2>Welcome to eBoard, ${data.firstName}! 🚀</h2>
    <p>Your account has been created for <span class="highlight">${data.orgName}</span>.</p>

    <h3 style="color: #1e40af;">Your Login Credentials:</h3>
    <div class="feature-section" style="background: #f1f5f9; border-left-color: #3b82f6;">
      <p style="color: #1e40af;"><strong>📧 Email:</strong></p>
      <p class="code" style="text-align: center; margin: 8px 0;">${data.email}</p>
      
      <p style="color: #1e40af; margin-top: 16px;"><strong>🔐 Activation Token:</strong></p>
      <p class="code" style="text-align: center; margin: 8px 0;">${data.tempPassword}</p>
    </div>

    <div style="background: #f0f9ff; border-left: 4px solid #0284c7; padding: 20px; margin: 20px 0; border-radius: 0 8px 8px 0;">
      <p style="color: #0c4a6e;"><strong>📋 Your Organisation Code:</strong></p>
      <p class="code" style="text-align: center; margin: 8px 0;">${data.orgCode}</p>
      <p style="font-size: 13px; color: #0c4a6e; margin: 12px 0;">You can use this code to invite team members to your organisation.</p>
    </div>

    <div style="text-align: center;">
      <a href="${data.loginLink}" class="btn">Log In Now</a>
    </div>

    <h3 style="color: #1e40af; margin-top: 24px;">Quick Start Guide:</h3>
    <ol style="padding-left: 20px; color: #475569;">
      <li style="margin: 10px 0;">Log in with your email and activation token</li>
      <li style="margin: 10px 0;">Create a secure password</li>
      <li style="margin: 10px 0;">Complete your profile</li>
      <li style="margin: 10px 0;">Explore the dashboard</li>
    </ol>

    <div class="info-box">
      <p><strong>Need help?</strong> Check out our user guide or contact support. We're here to ensure you get the most out of eBoard!</p>
    </div>
  `,
    `Your eBoard account is ready`,
  );
