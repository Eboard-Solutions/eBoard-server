import { baseTemplate } from './base.template';

export const meetingInvitationTemplate = (data: {
  recipientName: string;
  meetingTitle: string;
  date: string;
  time: string;
  location: string;
  organizer: string;
  meetingLink?: string;
  rsvpLink: string;
  checkInCode?: string;
}) =>
  baseTemplate(
    `
    <h2>You're Invited to a Meeting 📅</h2>
    <p>Hello ${data.recipientName},</p>
    <p>You've been invited to the following meeting:</p>

    <div class="feature-section" style="background: #f0f9ff; border-left-color: #0284c7;">
      <p><strong style="color: #0c4a6e;">📌 ${data.meetingTitle}</strong></p>
      <p>📅 <strong>Date:</strong> ${data.date}</p>
      <p>⏰ <strong>Time:</strong> ${data.time}</p>
      <p>📍 <strong>Location:</strong> ${data.location}</p>
      ${data.checkInCode ? `<p>🔐 <strong>Check-in Code:</strong> ${data.checkInCode}</p>` : ''}
      <p>👤 <strong>Organizer:</strong> ${data.organizer}</p>
      ${data.meetingLink ? `<p>🔗 <strong><a href="${data.meetingLink}" style="color: #0284c7; text-decoration: none;">Join Meeting</a></strong></p>` : ''}
    </div>

    <div style="text-align: center;">
      <a href="${data.rsvpLink}" class="btn">RSVP Now</a>
    </div>

    <div class="info-box">
      <p><strong>💡 Tip:</strong> Add this to your calendar so you don't forget!</p>
    </div>
  `,
    `You're invited: ${data.meetingTitle}`,
  );

export const meetingReminderTemplate = (data: {
  recipientName: string;
  meetingTitle: string;
  date: string;
  time: string;
  location: string;
  timeUntil: string;
  meetingLink?: string;
}) =>
  baseTemplate(
    `
    <h2>Meeting Reminder ⏰</h2>
    <p>Hello ${data.recipientName},</p>
    <p>Your meeting starts in <span class="highlight">${data.timeUntil}</span>. Don't be late!</p>

    <div class="feature-section" style="background: #fef3c7; border-left-color: #f59e0b;">
      <p style="color: #92400e;"><strong>📌 ${data.meetingTitle}</strong></p>
      <p style="color: #92400e;">📅 <strong>Date:</strong> ${data.date}</p>
      <p style="color: #92400e;">⏰ <strong>Time:</strong> ${data.time}</p>
      <p style="color: #92400e;">📍 <strong>Location:</strong> ${data.location}</p>
    </div>

    ${data.meetingLink ? `
    <div style="text-align: center;">
      <a href="${data.meetingLink}" class="btn">Join Meeting Now</a>
    </div>
    ` : ''}

    <div class="info-box">
      <p><strong>Tip:</strong> Log in a few minutes early to test your audio and video.</p>
    </div>
  `,
    `Reminder: ${data.meetingTitle} starts in ${data.timeUntil}`,
  );

export const meetingCancelledTemplate = (data: {
  recipientName: string;
  meetingTitle: string;
  date: string;
  reason?: string;
}) =>
  baseTemplate(
    `
    <h2>Meeting Cancelled ❌</h2>
    <p>Hello ${data.recipientName},</p>
    <p>Unfortunately, the following meeting has been cancelled:</p>

    <div class="feature-section" style="background: #fee2e2; border-left-color: #ef4444;">
      <p style="color: #7f1d1d;"><strong>📌 ${data.meetingTitle}</strong></p>
      <p style="color: #7f1d1d;">📅 <strong>Date:</strong> ${data.date}</p>
      ${data.reason ? `<p style="color: #7f1d1d;"><strong>Reason:</strong> ${data.reason}</p>` : ''}
    </div>

    <div class="info-box">
      <p><strong>Next steps:</strong> A new meeting date will be scheduled and communicated to you shortly.</p>
    </div>
  `,
    `Cancelled: ${data.meetingTitle}`,
  );
