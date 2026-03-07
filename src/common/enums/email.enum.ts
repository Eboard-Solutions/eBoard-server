export enum EmailTemplate {
  //Auth
  ACCOUNT_ACTIVATION = 'accountActivation',
  PASSWORD_RESET = 'passwordReset',
  PASSWORD_CHANGED = 'passwordChanged',
  WELCOME = 'welcome',

  //Organisation
  ORG_APPROVED = 'orgApproved',
  ORG_REJECTED = 'orgRejected',
  ORG_PENDING_APPROVAL = 'orgPendingApproval',
  //User onboarding
  USER_ONBOARDING = 'userOnboarding',

  //Meetings
  MEETING_IVITATION = 'meetingInvitation',
  MEETING_REMINDER = 'meetingReminder',
  MEETING_SUMMARY = 'meetingSummary',
  MEETING_CANCELLED = 'meetingCancelled',
  MEETING_UPDATED = 'meetingUpdated',

  //minutes
  MINUTES_APPROVED = 'minutesApproved',
  MINUTES_REJECTED = 'minutesRejected',
  MINUTES_PUBLISHED = 'minutesPublished',
  MINUTES_REVIEW_REQUESTED = 'minutesReviewRequested',
  //Agenda
  AGENDA_PUBLISHED = 'agendaPublished',
}
