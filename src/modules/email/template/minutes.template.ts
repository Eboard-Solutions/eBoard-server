import { baseTemplate } from './base.template';

export const minutesReviewRequestTemplate = (data: {
  reviewerName: string;
  meetingTitle: string;
  recorderName: string;
  reviewLink: string;
}) =>
  baseTemplate(
    `
    <h2>Meeting Minutes Submitted for Review 📋</h2>
    <p>Hello ${data.reviewerName},</p>
    <p>Meeting minutes have been submitted by ${data.recorderName} and are ready for your review:</p>

    <div class="feature-section" style="background: #f0f9ff; border-left-color: #0284c7;">
      <p><strong style="color: #0c4a6e;">📌 ${data.meetingTitle}</strong></p>
      <p style="color: #0c4a6e;">✍️ <strong>Recorded by:</strong> ${data.recorderName}</p>
    </div>

    <div style="text-align: center;">
      <a href="${data.reviewLink}" class="btn">Review Minutes</a>
    </div>

    <div class="info-box">
      <p><strong>⏰ Reminder:</strong> Please review and approve/reject these minutes as soon as possible so they can be published.</p>
    </div>
  `,
    `Minutes pending review: ${data.meetingTitle}`,
  );

export const minutesPublishedTemplate = (data: {
  recipientName: string;
  meetingTitle: string;
  date: string;
  viewLink: string;
}) =>
  baseTemplate(
    `
    <h2>Meeting Minutes Published ✓</h2>
    <p>Hello ${data.recipientName},</p>
    <p>The minutes for the following meeting have been approved and published:</p>

    <div class="feature-section" style="background: #ecfdf5; border-left-color: #10b981;">
      <p><strong style="color: #065f46;">📌 ${data.meetingTitle}</strong></p>
      <p style="color: #065f46;">📅 <strong>Date:</strong> ${data.date}</p>
    </div>

    <div style="text-align: center;">
      <a href="${data.viewLink}" class="btn">View Minutes</a>
    </div>

    <div class="info-box">
      <p><strong>📌 Save the link above</strong> to access these minutes anytime. They are now part of your official meeting records.</p>
    </div>
  `,
    `Published: ${data.meetingTitle} minutes`,
  );

export const agendaPublishedTemplate = (data: {
  recipientName: string;
  meetingTitle: string;
  date: string;
  agendaItems: string[];
  viewLink: string;
}) =>
  baseTemplate(
    `
    <h2>Meeting Agenda Published 📋</h2>
    <p>Hello ${data.recipientName},</p>
    <p>The agenda for the following meeting has been published:</p>

    <div class="feature-section" style="background: #f0f9ff; border-left-color: #0284c7;">
      <p><strong style="color: #0c4a6e;">📌 ${data.meetingTitle}</strong></p>
      <p style="color: #0c4a6e;">📅 <strong>Date:</strong> ${data.date}</p>
    </div>

    <h3 style="color: #1e40af; margin: 20px 0 12px 0;">Agenda Items:</h3>
    <ol style="padding-left: 20px; color: #475569;">
      ${data.agendaItems.map((item, index) => `<li style="margin: 10px 0; line-height: 1.6;"><strong>${index + 1}.</strong> ${item}</li>`).join('')}
    </ol>

    <div style="text-align: center;">
      <a href="${data.viewLink}" class="btn">View Full Agenda</a>
    </div>

    <div class="info-box">
      <p><strong>💡 Tip:</strong> Review the agenda before the meeting so you're prepared to contribute.</p>
    </div>
  `,
    `Agenda published: ${data.meetingTitle}`,
  );
