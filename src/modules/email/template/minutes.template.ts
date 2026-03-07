import { baseTemplate } from './base.template';

export const minutesReviewRequestTemplate = (data: {
  reviewerName: string;
  meetingTitle: string;
  recorderName: string;
  reviewLink: string;
}) =>
  baseTemplate(
    `
    <h2>Minutes Ready for Review</h2>
    <p>Hello ${data.reviewerName},</p>
    <p>Meeting minutes have been submitted for your review:</p>
    <div class="info-box">
      <p><strong>Meeting:</strong> ${data.meetingTitle}</p>
      <p><strong>Recorded by:</strong> ${data.recorderName}</p>
    </div>
    <div style="text-align: center;">
      <a href="${data.reviewLink}" class="btn">Review Minutes</a>
    </div>
  `,
    `Review requested: ${data.meetingTitle} minutes`,
  );

export const minutesPublishedTemplate = (data: {
  recipientName: string;
  meetingTitle: string;
  date: string;
  viewLink: string;
}) =>
  baseTemplate(
    `
    <h2>Meeting Minutes Published</h2>
    <p>Hello ${data.recipientName},</p>
    <p>The minutes for the following meeting have been published:</p>
    <div class="info-box">
      <p><strong>Meeting:</strong> ${data.meetingTitle}</p>
      <p><strong>Date:</strong> ${data.date}</p>
    </div>
    <div style="text-align: center;">
      <a href="${data.viewLink}" class="btn">View Minutes</a>
    </div>
  `,
    `Minutes published: ${data.meetingTitle}`,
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
    <h2>Meeting Agenda Published</h2>
    <p>Hello ${data.recipientName},</p>
    <p>The agenda for the following meeting has been published:</p>
    <div class="info-box">
      <p><strong>Meeting:</strong> ${data.meetingTitle}</p>
      <p><strong>Date:</strong> ${data.date}</p>
    </div>
    <h3 style="color: #1a237e;">Agenda Items</h3>
    <ol style="padding-left: 20px;">
      ${data.agendaItems.map((item) => `<li style="margin: 6px 0;">${item}</li>`).join('')}
    </ol>
    <div style="text-align: center;">
      <a href="${data.viewLink}" class="btn">View Full Agenda</a>
    </div>
  `,
    `Agenda published: ${data.meetingTitle}`,
  );
