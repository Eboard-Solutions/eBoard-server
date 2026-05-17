import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as Brevo from '@getbrevo/brevo';
import {
  accountActivationTemplate,
  passwordChangedTemplate,
  passwordResetTemplate,
  welcomeTemplate,
} from './template/auth.template';
import {
  orgApprovedTemplate,
  orgPendingApprovalTemplate,
  orgRejectedTemplate,
  userOnboardingTemplate,
} from './template/organisation.template';
import {
  meetingCancelledTemplate,
  meetingInvitationTemplate,
  meetingReminderTemplate,
} from './template/meeting.template';
import {
  agendaPublishedTemplate,
  minutesPublishedTemplate,
  minutesReviewRequestTemplate,
} from './template/minutes.template';

export interface EmailRecipient {
  email: string;
  name: string;
}
import { buildFrontendUrl } from '../../common/helper/url.helper';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly apiInstance: Brevo.TransactionalEmailsApi;
  private readonly senderEmail: string;
  private readonly senderCompany: string;

  constructor(private readonly configService: ConfigService) {
    this.apiInstance = new Brevo.TransactionalEmailsApi();

    this.apiInstance.setApiKey(
      Brevo.TransactionalEmailsApiApiKeys.apiKey,
      this.getRequiredConfig('BREVO_API_KEY'),
    );

    this.senderEmail =
      this.configService.getOrThrow<string>('BREVO_SENDER_EMAIL');

    this.senderCompany = this.configService.getOrThrow<string>(
      'BREVO_SENDER_COMPANY',
    );
  }

  //helper function to check env are set
  private getRequiredConfig(key: string): string {
    const value = this.configService.getOrThrow<string>(key);
    if (!value)
      throw new Error(
        `Config validation error: Missing environment variable "${key}"`,
      );
    return value;
  }

  //helper to build frontend urls with optional query params
  // private buildFrontendUrl(path: string, query?: Record<string, string>): string {
  //   const base = this.frontendUrl.replace(/\/+$/, '');
  //   const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  //   const url = new URL(`${base}${normalizedPath}`);
  //   if (query) {
  //     for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v);
  //   }
  //   return url.toString();
  // }

  //main send method
  private async sendEmail(
    to: EmailRecipient[],
    subject: string,
    htmlContent: string,
  ): Promise<void> {
    const sendSmtpEmail = new Brevo.SendSmtpEmail();

    sendSmtpEmail.sender = {
      email: this.senderEmail,
      name: this.senderCompany,
    };

    sendSmtpEmail.to = to.map((r) => ({
      email: r.email,
      name: r.name || r.email,
    }));

    sendSmtpEmail.subject = subject;
    sendSmtpEmail.htmlContent = htmlContent;

    try {
      await this.apiInstance.sendTransacEmail(sendSmtpEmail);
      this.logger.log(
        `Email send: "${subject}" to ${to.map((r) => r.email).join(', ')}`,
      );
    } catch (error) {
      const err = error as {
        response?: { statusCode?: number; body?: { message?: string } };
        status?: number | string;
        message?: string;
      };
      const status = err?.response?.statusCode ?? err.status ?? 'unknown';
      const message = err?.response?.body?.message ?? err.message ?? 'Unknown error';
      this.logger.error(
        `Failed to send email: "${subject}" to ${to.map((r) => r.email).join(', ')}\n` + `Error [${status}]: ${message}`,
      );
      throw new Error(`Failed to send email: ${message} (status: ${status})`);
    }
  }

  /* ================= AUTH MAILS =================*/
  //activationemail
  async sendAccountActivation(
    to: EmailRecipient,
    data: {
      firstName: string;
      activationToken: string;
      orgName: string;
    },
  ): Promise<void> {
    const activationLink = buildFrontendUrl('/auth/activate-account', {
      token: data.activationToken,
    });

    await this.sendEmail(
      [to],
      'Activate Your eBoard Account',
      accountActivationTemplate({
        firstName: data.firstName,
        activationLink,
        orgName: data.orgName,
      }),
    );
  }
  //passwordreset
  async sendPasswordReset(
    to: EmailRecipient,
    data: {
      firstName: string;
      resetToken: string;
    },
  ): Promise<void> {
    const resetLink = buildFrontendUrl('/auth/reset-password', {
      token: data.resetToken,
    });

    await this.sendEmail(
      [to],
      'Reset Your eBoard password',
      passwordResetTemplate({
        firstName: data.firstName,
        resetLink,
      }),
    );
  }

  //welcome email
  async sendWelcome(
    to: EmailRecipient,
    data: {
      firstName: string;
      orgName: string;
      orgCode: string;
    },
  ): Promise<void> {
    await this.sendEmail(
      [to],
      'Welcome to eBoard!',
      welcomeTemplate({
        ...data,
        loginLink: buildFrontendUrl('/auth/signin'),
      }),
    );
  }
  //passwordchange
  async sendPasswordChanged(
    to: EmailRecipient,
    data: {
      firstName: string;
    },
  ): Promise<void> {
    await this.sendEmail(
      [to],
      'Your eBoard password has been changed',
      passwordChangedTemplate(data),
    );
  }

  /* =================ORG MAILS ================= */
  //approval email
  async sendOrgPendingApproval(
    to: EmailRecipient[],
    data: {
      orgName: string;
      adminName: string;
      adminEmail: string;
    },
  ): Promise<void> {
    //send individually so we can personalize greeting
    for (const recipient of to) {
      await this.sendEmail(
        [recipient],
        `New Organisation Registration: ${data.orgName}`,
        orgPendingApprovalTemplate({
          superAdminName: recipient.name || 'Super Admin',
          orgName: data.orgName,
          adminName: data.adminName,
          adminEmail: data.adminEmail,
          reviewLink: buildFrontendUrl('/super-admin/organisations'),
        }),
      );
    }
  }
  //org approved

  async sendOrgApproved(
    to: EmailRecipient,
    data: {
      adminName: string;
      orgName: string;
      orgCode: string;
    },
  ): Promise<void> {
    await this.sendEmail(
      [to],
      `Organisation Registration Update: ${data.orgName}`,
      orgApprovedTemplate({
        ...data,
        loginLink: buildFrontendUrl('/auth/signin'),
      }),
    );
  }
  //rejection mail
  async sendOrgRejected(
    to: EmailRecipient,
    data: {
      adminName: string;
      orgName: string;
      rejectionReason?: string;
    },
  ): Promise<void> {
    await this.sendEmail(
      [to],
      `Organisation registration Update: ${data.orgName}`,
      orgRejectedTemplate(data),
    );
  }
  //user onboarding

  async userUserOnboarding(
    to: EmailRecipient,
    data: {
      firstName: string;
      email: string;
      tempPassword: string;
      orgName: string;
      orgCode: string;
    },
  ): Promise<void> {
    await this.sendEmail(
      [to],
      'Welcome to eBoard - Your Account is ready',
      userOnboardingTemplate({
        ...data,
        loginLink: buildFrontendUrl('/auth/signin'),
      }),
    );
  }

  /*================MEETING EMAILS =================== */
  //meeting invitation
  async sendMeetingInvitation(
    to: EmailRecipient[],
    data: {
      meetingTitle: string;
      date: string;
      time: string;
      location: string;
      organizer: string;
      meetingLink?: string;
      rsvpLink: string;
      checkInCode?: string;
    },
  ): Promise<void> {
    for (const recipient of to) {
      await this.sendEmail(
        [recipient],
        `Meeting Invitation: ${data.meetingTitle}`,
        meetingInvitationTemplate({
          recipientName: recipient.name || recipient.email,
          meetingTitle: data.meetingTitle,
          date: data.date,
          time: data.time,
          location: data.location,
          organizer: data.organizer,
          meetingLink: data.meetingLink,
          rsvpLink: buildFrontendUrl(`/meetings/${data.rsvpLink}/rsvp`),
          checkInCode: data.checkInCode,
        }),
      );
    }
  }
  //meeting reminder

  async sendMeetingReminder(
    to: EmailRecipient[],
    data: {
      meetingTitle: string;
      date: string;
      time: string;
      location: string;
      timeUntil: string;
      meetingLink?: string;
    },
  ): Promise<void> {
    for (const recipient of to) {
      await this.sendEmail(
        [recipient],
        `Reminder: ${data.meetingTitle}`,
        meetingReminderTemplate({
          recipientName: recipient.name || recipient.email,
          ...data,
        }),
      );
    }
  }
  //meeting cancelled

  async sendMeetingCancelled(
    to: EmailRecipient[],
    data: {
      meetingTitle: string;
      date: string;
      reason?: string;
    },
  ): Promise<void> {
    for (const recipient of to) {
      await this.sendEmail(
        [recipient],
        `Meeting cancelled: ${data.meetingTitle}`,
        meetingCancelledTemplate({
          recipientName: recipient.name || recipient.email,
          ...data,
        }),
      );
    }
  }
  /** ===============MINUTES AND AGENDA =================== */
  //minutes review request
  async sendMinutesReviewRequest(
    to: EmailRecipient[],
    data: {
      meetingTitle: string;
      recorderName: string;
      minutesId: string;
    },
  ): Promise<void> {
    for (const recipient of to) {
      await this.sendEmail(
        [recipient],
        `Review Requested: ${data.meetingTitle} Minutes`,
        minutesReviewRequestTemplate({
          reviewerName: recipient.name || recipient.email,
          meetingTitle: data.meetingTitle,
          recorderName: data.recorderName,
          reviewLink: buildFrontendUrl(
            `/minutes/${data.minutesId}/review`,
          ),
        }),
      );
    }
  }
  //published minutes
  async sendMinutesPublished(
    to: EmailRecipient[],
    data: {
      meetingTitle: string;
      date: string;
      minutesId: string;
    },
  ): Promise<void> {
    for (const recipient of to) {
      await this.sendEmail(
        [recipient],
        `Minutes Published: ${data.meetingTitle}`,
        minutesPublishedTemplate({
          recipientName: recipient.name || recipient.email,
          meetingTitle: data.meetingTitle,
          date: data.date,
          viewLink: buildFrontendUrl(`/minutes/${data.minutesId}`),
        }),
      );
    }
  }

  //published agenda
  async sendAgendaPublished(
    to: EmailRecipient[],
    data: {
      meetingTitle: string;
      date: string;
      agendaItems: string[];
      agendaId: string;
    },
  ): Promise<void> {
    for (const recipient of to) {
      await this.sendEmail(
        [recipient],
        `Agenda Published: ${data.meetingTitle}`,
        agendaPublishedTemplate({
          recipientName: recipient.name || recipient.email,
          meetingTitle: data.meetingTitle,
          date: data.date,
          agendaItems: data.agendaItems,
          viewLink: buildFrontendUrl(`/agendas/${data.agendaId}`),
        }),
      );
    }
  }
}
