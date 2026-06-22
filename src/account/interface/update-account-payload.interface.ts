export interface UpdateAccountPayload {
    accountId: string;
    nickname?: string | null;
    phone?: string | null;
    email?: string | null;
    avatarUrl?: string | null;
}
