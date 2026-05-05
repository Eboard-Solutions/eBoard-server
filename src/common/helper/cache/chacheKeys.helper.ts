export class CacheKeys {

    static users = `users:all`
    static orgUsers = `organisation-users:all`
    static user = (id: string) => `users:${id}`;
    static userPermissions = (id: string) => `/users/${id}/permissions`;

    static documents = `documents:all`;
    static document = (id: string) => `documents:${id}`;


    static minutes = 'minutes:all';
    static minute = (id: string) => `minutes:${id}`;
    static minuteByMeeting = (id: string) => `meeting/minute:${id}`;

    static discussions = 'discussions:all';
    static discussion = (id: string) => `discussions:${id}`;

    static notifications = 'notifications:all';
    static notification = (id: string) => `notification:${id}`;


    static organisations = 'organisations:all';
    static myOrganisation = 'organisation:my';
    static organisation = (id: string) => `organisation:${id}`;

    static polls = 'polls:all'
    static poll = (id: string) => `polls:${id}`

    static orgSettings = 'orgSettings:all'
    static orgSetting = (id: string) => `orgSetting:${id}`

    static tasks = 'tasks:all'
    static task = (id: string) => `task:${id}`
}