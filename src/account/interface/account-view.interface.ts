import { AccountStatus } from '../enum/account-status.enum';

export interface AccountView {
    id: string;
    username: string;
    nickname: string | null;
    phone: string | null;
    email: string | null;
    avatarUrl: string | null;
    status: AccountStatus;
    realName: string | null;
    idCardNo: string | null;
    realNameVerifiedAt: Date | null;
    banReason: string | null;
    bannedAt: Date | null;
    deviceInfo: Record<string, unknown> | null;
    deviceUpdatedAt: Date | null;
}
