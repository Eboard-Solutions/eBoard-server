export class CacheKeys {

    static agendaBaseKey = 'agendas'
    static agendas = `${this.agendaBaseKey}:all`
    static agendaByMeeting = (id: string) =>  `${this.agendaBaseKey}:meetingAgenda:${id}`
    static agenda = (id: string) => `${this.agendaBaseKey}:${id}`;

    static announcementBaseKey = 'announcements'
    static announcements = `${this.announcementBaseKey}:all`
    static announcement = (id: string) =>  `${this.announcementBaseKey}:${id}`

    static userBaseKey = 'users'
    static users = `${this.userBaseKey}:all`
    static orgUsers = `${this.userBaseKey}:org:all`
    static user = (id: string) => `${this.userBaseKey}:${id}`;
    static userPermissions = (id: string) => `${this.userBaseKey}:${id}:permissions`;

    static documentBaseKey = 'documents'
    static documents = `${this.documentBaseKey}:all`;
    static document = (id: string) => `${this.documentBaseKey}:${id}`;

    static minuteBaseKey = 'minutes'
    static minutes = `${this.minuteBaseKey}:all`;
    static minute = (id: string) => `${this.minuteBaseKey}:${id}`;
    static minuteByMeeting = (id: string) => `${this.minuteBaseKey}:meeting:${id}`;

    static discussionBaseKey = 'discussions'
    static discussions = `${this.discussionBaseKey}:all`;
    static discussion = (id: string) => `${this.discussionBaseKey}:${id}`;

    static notificationBaseKey = 'notifications'
    static notifications = `${this.notificationBaseKey}:all`;
    static notification = (id: string) => `${this.notificationBaseKey}:${id}`;

    static organisationBaseKey = 'organisations'
    static organisations = `${this.organisationBaseKey}:all`;
    static myOrganisation = `${this.organisationBaseKey}:my`;
    static organisation = (id: string) => `${this.organisationBaseKey}:${id}`;

    static pollBaseKey = 'polls'
    static polls = `${this.pollBaseKey}:all`
    static poll = (id: string) => `${this.pollBaseKey}:${id}`

    static orgSettingBaseKey = 'orgSettings'
    static orgSettings = `${this.orgSettingBaseKey}:all`
    static orgSetting = (id: string) => `${this.orgSettingBaseKey}:${id}`

    static taskBaseKey = 'tasks'
    static tasks = `${this.taskBaseKey}:all`
    static task = (id: string) => `${this.taskBaseKey}:${id}`
}