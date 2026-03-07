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
}) =>
  baseTemplate(
    `
    <h2>Meeting Invitation</h2>
    <p>Hello ${data.recipientName},</p>
    <p>You've been invited to the following meeting:</p>
    <div class="info-box">
      <p><strong>Meeting:</strong> ${data.meetingTitle}</p>
      <p><strong>Date:</strong> ${data.date}</p>
      <p><strong>Time:</strong> ${data.time}</p>
      <p><strong>Location:</strong> ${data.location}</p>
      <p><strong>Organizer:</strong> ${data.organizer}</p>
      ${data.meetingLink ? `<p><strong>Join Link:</strong> <a href="${data.meetingLink}">${data.meetingLink}</a></p>` : ''}
    </div>
    <div style="text-align: center;">
      <a href="${data.rsvpLink}" class="btn">RSVP Now</a>
    </div>
  `,
    `Meeting Invitation: ${data.meetingTitle}`,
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
    <h2>Meeting Reminder</h2>
    <p>Hello ${data.recipientName},</p>
    <p>This is a reminder that your meeting starts in <span class="highlight">${data.timeUntil}</span>.</p>
    <div class="info-box">
      <p><strong>Meeting:</strong> ${data.meetingTitle}</p>
      <p><strong>Date:</strong> ${data.date}</p>
      <p><strong>Time:</strong> ${data.time}</p>
      <p><strong>Location:</strong> ${data.location}</p>
    </div>
    ${data.meetingLink ? `<div style="text-align: center;"><a href="${data.meetingLink}" class="btn">Join Meeting</a></div>` : ''}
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
    <h2>Meeting Cancelled</h2>
    <p>Hello ${data.recipientName},</p>
    <p>The following meeting has been cancelled:</p>
    <div class="info-box">
      <p><strong>Meeting:</strong> ${data.meetingTitle}</p>
      <p><strong>Date:</strong> ${data.date}</p>
      ${data.reason ? `<p><strong>Reason:</strong> ${data.reason}</p>` : ''}
    </div>
  `,
    `Cancelled: ${data.meetingTitle}`,
  );
