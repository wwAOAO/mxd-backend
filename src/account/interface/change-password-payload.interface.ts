export interface ChangePasswordPayload {
    accountId: string;
    oldPassword?: string;
    newPassword?: string;
}
