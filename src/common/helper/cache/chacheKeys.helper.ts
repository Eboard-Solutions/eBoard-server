export class CacheKeys {

    static allUsers = `users:all`
    static orgUsers = `organisation-users:all`
    static user = (id: string) => `users:${id}`;
    static userPermissions = (id: string) => `/users/${id}/permissions`;

    static documents = `documents/get-all`;
    static document = (id: string) => `/documents/${id}`;


    static allTracks = 'tracks:all';
    static track = (id: string) => `tracks:${id}`;

    static discussions = 'discussions:all';
    static discussion = (id: string) => `discussions:${id}`;

    static gigs = 'gigs:all';
    static gig = (id: string) => `gigs:${id}`;

    static replies = 'replies:all';
    static reply = (id: string) => `replies:${id}`;

    static resources = 'resources:all';
    static resource = (id: string) => `resources:${id}`;

    static streak = (id: string) => `streak:${id}`;

    static roleApplications = 'role-applications:all';
    static roleApplication = (id: string) => `roleApplications:${id}`;

    static notifications = 'notifications:all';
    static notification = (id: string) => `notifications:${id}`;

    static gamificationsLeaderboard = 'gamificationsLeaderboard:all';
    static gamificationsUserBadges = (id: string) =>
        `gamificationsUserBadges:${id}`;

    static marketPlaceProducts = 'marketPlaceProducts:all';
    static marketPlaceProduct = (id: string) => `marketPlaceProduct:${id}`;
    static marketPlaceOrders = 'marketPlaceOrders:all';
    static marketPlaceOrder = (id: string) => `marketPlaceOrders:${id}`;

    static questions = 'questions:all';
    static question = (id: string) => `question:${id}`;
}