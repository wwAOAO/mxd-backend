export interface AuthUser {
    userId: string;
    sessionId: string;
    roleId?: string;
}

export type DeviceInfo = Record<string, unknown>;
