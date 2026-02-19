export enum AudienceType {
    ALL = "ALL",
    BOARD_ONLY = "BOARD_ONLY",
    ADMIN_ONLY = "ADMIN_ONLY",
    SPECIFIC = "SPECIFIC"
}

export type Audience =
    | { type: AudienceType.ALL }
    | { type: AudienceType.BOARD_ONLY }
    | { type: AudienceType.ADMIN_ONLY }
    | { type: AudienceType.SPECIFIC; userIds: string[] };

export const AudienceValues = {
    ALL: { type: AudienceType.ALL } as const,
    BOARD_ONLY: { type: AudienceType.BOARD_ONLY } as const,
    ADMIN_ONLY: { type: AudienceType.ADMIN_ONLY } as const,
    SPECIFIC: (userIds: string[]): Audience => ({ type: AudienceType.SPECIFIC, userIds })
};