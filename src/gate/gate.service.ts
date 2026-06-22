import { BadRequestException, HttpException, Inject, Injectable, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { AuthUser } from '../account/interface/auth-user.interface';
import { AccountView } from '../account/interface/account-view.interface';
import { ACCOUNT_MICRO, ACCOUNT_MICRO_EVENT } from '../account/micro/account-micro';
import { TokenPair } from '../account/token.service';
import { RoleStatRollView } from '../role/interface/role-stat-roll-view.interface';
import { RoleView } from '../role/interface/role-view.interface';
import { ROLE_MICRO, ROLE_MICRO_EVENT } from '../role/micro/role-micro';
import { ChangePasswordDto } from './account/dto/change-password.dto';
import { LoginDto } from './account/dto/login.dto';
import { UpdateDeviceInfoDto } from './account/dto/update-device-info.dto';
import { UpdateProfileDto } from './account/dto/update-profile.dto';
import { VerifyRealNameDto } from './account/dto/verify-real-name.dto';
import { CreateRoleDto } from './role/dto/create-role.dto';

@Injectable()
export class GateService {
    private readonly logger = new Logger(GateService.name);

    constructor(
        @Inject(ACCOUNT_MICRO.NAME) private readonly accountClient: ClientProxy,
        @Inject(ROLE_MICRO.NAME) private readonly roleClient: ClientProxy,
    ) {}

    async login(loginPayload: LoginDto): Promise<TokenPair> {
        return this.route<TokenPair>(ACCOUNT_MICRO_EVENT.LOGIN, loginPayload);
    }

    async refresh(refreshToken: string | undefined): Promise<TokenPair> {
        if (!refreshToken) {
            throw new BadRequestException('refreshToken is required');
        }

        return this.route<TokenPair>(ACCOUNT_MICRO_EVENT.REFRESH_TOKEN, { refreshToken });
    }

    async logout(user: AuthUser | undefined): Promise<{ success: true }> {
        return this.route<{ success: true }>(ACCOUNT_MICRO_EVENT.LOGOUT, { user });
    }

    async getProfile(accountId: string): Promise<AccountView> {
        return this.route<AccountView>(ACCOUNT_MICRO_EVENT.GET_PROFILE, { accountId });
    }

    async updateProfile(accountId: string, payload: UpdateProfileDto): Promise<AccountView> {
        return this.route<AccountView>(ACCOUNT_MICRO_EVENT.UPDATE_PROFILE, {
            accountId,
            ...payload,
        });
    }

    async changePassword(accountId: string, payload: ChangePasswordDto): Promise<{ success: true }> {
        return this.route<{ success: true }>(ACCOUNT_MICRO_EVENT.CHANGE_PASSWORD, {
            accountId,
            oldPassword: payload.oldPassword,
            newPassword: payload.newPassword,
        });
    }

    async verifyRealName(accountId: string, payload: VerifyRealNameDto): Promise<AccountView> {
        return this.route<AccountView>(ACCOUNT_MICRO_EVENT.VERIFY_REAL_NAME, {
            accountId,
            realName: payload.realName,
            idCardNo: payload.idCardNo,
        });
    }

    async updateDeviceInfo(accountId: string, payload: UpdateDeviceInfoDto): Promise<AccountView> {
        return this.route<AccountView>(ACCOUNT_MICRO_EVENT.UPDATE_DEVICE_INFO, {
            accountId,
            deviceInfo: payload.deviceInfo,
        });
    }

    async ban(accountId: string, reason?: string): Promise<AccountView> {
        return this.route<AccountView>(ACCOUNT_MICRO_EVENT.BAN, { accountId, reason });
    }

    async unban(accountId: string): Promise<AccountView> {
        return this.route<AccountView>(ACCOUNT_MICRO_EVENT.UNBAN, { accountId });
    }

    async createRole(accountId: string, payload: CreateRoleDto): Promise<RoleView> {
        return this.route<RoleView>(ROLE_MICRO_EVENT.CREATE_ROLE, {
            accountId,
            ...payload,
        });
    }

    async rollCreateRoleStat(accountId: string): Promise<RoleStatRollView> {
        return this.route<RoleStatRollView>(ROLE_MICRO_EVENT.ROLL_CREATE_ROLE_STAT, { accountId });
    }

    async listAccountRoles(accountId: string): Promise<RoleView[]> {
        return this.route<RoleView[]>(ROLE_MICRO_EVENT.LIST_ACCOUNT_ROLES, { accountId });
    }

    async loginRole(
        user: AuthUser,
        roleId: string,
    ): Promise<Omit<TokenPair, 'refreshToken' | 'refreshExpiresIn'> & { role: RoleView }> {
        const role = await this.route<RoleView>(ROLE_MICRO_EVENT.GET_ACCOUNT_ROLE, {
            accountId: user.userId,
            roleId,
        });
        const token = await this.route<Omit<TokenPair, 'refreshToken' | 'refreshExpiresIn'>>(
            ACCOUNT_MICRO_EVENT.SIGN_ROLE_ACCESS_TOKEN,
            { user, roleId: role.id },
        );

        return { ...token, role };
    }

    private async route<T>(event: ACCOUNT_MICRO_EVENT | ROLE_MICRO_EVENT, payload: unknown): Promise<T> {
        const startedAt = Date.now();
        try {
            const client = this.getClient(event);
            const result = await firstValueFrom(client.send<T>(event, payload));
            this.logger.log({
                message: 'GATE route success',
                event,
                durationMs: `${Date.now() - startedAt}ms`,
            });
            return result;
        } catch (error) {
            this.logger.error(
                {
                    message: 'GATE route failed',
                    event,
                    durationMs: `${Date.now() - startedAt}ms`,
                },
                error instanceof Error ? error.stack : undefined,
            );
            if (isSerializedHttpException(error)) {
                throw new HttpException(error.message ?? error.error ?? 'Request failed', error.statusCode);
            }

            throw error;
        }
    }

    private getClient(event: ACCOUNT_MICRO_EVENT | ROLE_MICRO_EVENT): ClientProxy {
        if (Object.values(ROLE_MICRO_EVENT).includes(event as ROLE_MICRO_EVENT)) {
            return this.roleClient;
        }

        return this.accountClient;
    }
}

interface SerializedHttpException {
    statusCode?: unknown;
    message?: unknown;
    error?: unknown;
}

function isSerializedHttpException(error: unknown): error is SerializedHttpException & { statusCode: number } {
    if (typeof error !== 'object' || error === null) {
        return false;
    }

    return typeof (error as SerializedHttpException).statusCode === 'number';
}
