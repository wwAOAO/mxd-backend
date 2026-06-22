import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRedis } from '@nestjs-modules/ioredis';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import Redis from 'ioredis';
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { QueryFailedError, Repository } from 'typeorm';
import { TokenConfig } from '../common/config/token-config';
import { AccountEntity } from './entity/account.entity';
import { AccountView } from './interface/account-view.interface';
import { AccountStatus } from './enum/account-status.enum';
import { TokenPair, TokenService } from './token.service';
import { LoginPayload } from './interface/login-pay-load.interface';
import { AuthUser, DeviceInfo } from './interface/auth-user.interface';
import { UpdateAccountPayload } from './interface/update-account-payload.interface';
import { ChangePasswordPayload } from './interface/change-password-payload.interface';

@Injectable()
export class AccountService {
    private readonly tokenConfig: TokenConfig;

    constructor(
        @InjectRedis() private readonly redis: Redis,
        @InjectRepository(AccountEntity) private readonly accountRepository: Repository<AccountEntity>,
        private readonly configService: ConfigService,
        private readonly tokenService: TokenService,
    ) {
        this.tokenConfig = this.configService.getOrThrow<TokenConfig>('token-config');
    }

    // 根据用户名查询账号，登录时用于判断账号是否存在。
    async findByUsername(username: string): Promise<AccountView | null> {
        const account = await this.accountRepository.findOne({
            where: { username },
            withDeleted: false,
        });

        return account ? this.toView(account) : null;
    }

    // 创建新账号，用户名重复时返回已存在账号。
    async create(username: string, passwordHash: string): Promise<AccountView> {
        if (!username.trim()) {
            throw new BadRequestException('username is required');
        }
        if (!passwordHash.trim()) {
            throw new BadRequestException('passwordHash is required');
        }

        try {
            const account = await this.accountRepository.save(
                this.accountRepository.create({
                    username,
                    passwordHash,
                    nickname: username,
                    status: AccountStatus.ENABLED,
                }),
            );

            return this.toView(account);
        } catch (error) {
            if (this.isUniqueViolation(error)) {
                const account = await this.findByUsername(username);
                if (account) {
                    return account;
                }
            }

            throw error;
        }
    }

    // 用户登录：校验账号密码、账号状态，并签发访问令牌和刷新令牌。
    async login(loginPayload: LoginPayload): Promise<TokenPair> {
        const username = loginPayload.username?.trim();
        const password = loginPayload.password?.trim();
        if (!username) {
            throw new BadRequestException('username is required');
        }
        if (!password) {
            throw new BadRequestException('password is required');
        }

        const account = await this.findOrCreateAccount(username, password);
        if (account.status !== AccountStatus.ENABLED) {
            throw new UnauthorizedException('account is disabled');
        }
        if (!this.verifyPassword(password, account.passwordHash)) {
            throw new UnauthorizedException('username or password is invalid');
        }

        await this.touchLastLogin(account.id);
        return this.issueTokenPair(account.id, randomUUID());
    }

    // 使用刷新令牌换取新的令牌对。
    async refresh(refreshToken: string | undefined): Promise<TokenPair> {
        if (!refreshToken?.trim()) {
            throw new BadRequestException('refreshToken is required');
        }

        const payload = this.tokenService.verifyRefreshToken(refreshToken);
        const savedHash = await this.redis.get(this.refreshTokenKey(payload.sid));
        if (!savedHash || savedHash !== this.hashToken(refreshToken)) {
            throw new UnauthorizedException('refresh token is invalid');
        }
        const account = await this.findEntityByIdForAuth(payload.sub);
        if (account.status !== AccountStatus.ENABLED) {
            throw new UnauthorizedException('account is disabled');
        }

        return this.issueTokenPair(payload.sub, payload.sid);
    }

    // 用户登出：删除当前会话的刷新令牌缓存。
    async logout(user: AuthUser | undefined): Promise<{ success: true }> {
        if (!user) {
            throw new UnauthorizedException('access token is invalid');
        }

        await this.redis.del(this.refreshTokenKey(user.sessionId));
        return { success: true };
    }

    // 校验访问令牌，并转换为 HTTP 层使用的认证用户。
    async verifyAccessToken(accessToken: string | undefined): Promise<AuthUser> {
        if (!accessToken) {
            throw new UnauthorizedException('access token is required');
        }

        const payload = this.tokenService.verifyAccessToken(accessToken);
        const savedRefreshTokenHash = await this.redis.get(this.refreshTokenKey(payload.sid));
        if (!savedRefreshTokenHash) {
            throw new UnauthorizedException('session is invalid');
        }

        const account = await this.findEntityByIdForAuth(payload.sub);
        if (account.status !== AccountStatus.ENABLED) {
            throw new UnauthorizedException('account is disabled');
        }

        return {
            userId: payload.sub,
            sessionId: payload.sid,
            roleId: payload.rid,
        };
    }

    async signRoleAccessToken(
        user: AuthUser | undefined,
        roleId: string,
    ): Promise<Omit<TokenPair, 'refreshToken' | 'refreshExpiresIn'>> {
        if (!user) {
            throw new UnauthorizedException('access token is invalid');
        }
        if (!roleId?.trim()) {
            throw new BadRequestException('roleId is required');
        }

        const savedRefreshTokenHash = await this.redis.get(this.refreshTokenKey(user.sessionId));
        if (!savedRefreshTokenHash) {
            throw new UnauthorizedException('session is invalid');
        }

        return this.tokenService.signRoleAccessToken(user.userId, user.sessionId, roleId);
    }

    // 更新账号最近登录时间。
    async touchLastLogin(accountId: string): Promise<void> {
        await this.accountRepository.update(accountId, { lastLoginAt: new Date() });
    }

    // 写入实名信息并标记实名认证通过时间。
    async verifyRealName(accountId: string, realName: string, idCardNo: string): Promise<AccountView> {
        if (!realName.trim()) {
            throw new BadRequestException('realName is required');
        }
        if (!idCardNo.trim()) {
            throw new BadRequestException('idCardNo is required');
        }

        // TODO: 实名认证

        await this.accountRepository.update(accountId, {
            realName,
            idCardNo,
            realNameVerifiedAt: new Date(),
        });

        return this.findByIdOrThrow(accountId);
    }

    // 封禁账号，后续登录会被 GateService 拦截。
    async ban(accountId: string, reason?: string): Promise<AccountView> {
        await this.accountRepository.update(accountId, {
            status: AccountStatus.DISABLED,
            banReason: reason?.trim() || null,
            bannedAt: new Date(),
        });

        return this.findByIdOrThrow(accountId);
    }

    // 解除账号封禁并清空封禁信息。
    async unban(accountId: string): Promise<AccountView> {
        await this.accountRepository.update(accountId, {
            status: AccountStatus.ENABLED,
            banReason: null,
            bannedAt: null,
        });

        return this.findByIdOrThrow(accountId);
    }

    // 更新账号最近上报的设备信息。
    async updateDeviceInfo(accountId: string, deviceInfo: DeviceInfo): Promise<AccountView> {
        if (!deviceInfo || typeof deviceInfo !== 'object' || Array.isArray(deviceInfo)) {
            throw new BadRequestException('deviceInfo must be an object');
        }

        const account = await this.findEntityByIdOrThrow(accountId);
        account.deviceInfo = deviceInfo;
        account.deviceUpdatedAt = new Date();

        return this.toView(await this.accountRepository.save(account));
    }

    // 修改账号基础资料。
    async getProfile(accountId: string): Promise<AccountView> {
        return this.findByIdOrThrow(accountId);
    }

    async updateProfile(payload: UpdateAccountPayload): Promise<AccountView> {
        const account = await this.findEntityByIdOrThrow(payload.accountId);
        let hasChange = false;

        if (payload.nickname !== undefined) {
            account.nickname = this.normalizeNullableText(payload.nickname, 'nickname');
            hasChange = true;
        }
        if (payload.phone !== undefined) {
            account.phone = this.normalizeNullableText(payload.phone, 'phone');
            hasChange = true;
        }
        if (payload.email !== undefined) {
            account.email = this.normalizeNullableText(payload.email, 'email');
            hasChange = true;
        }
        if (payload.avatarUrl !== undefined) {
            account.avatarUrl = this.normalizeNullableText(payload.avatarUrl, 'avatarUrl');
            hasChange = true;
        }

        if (!hasChange) {
            throw new BadRequestException('no account profile fields to update');
        }

        try {
            return this.toView(await this.accountRepository.save(account));
        } catch (error) {
            if (this.isUniqueViolation(error)) {
                throw new BadRequestException('phone or email already exists');
            }

            throw error;
        }
    }

    // 签发令牌对，并把刷新令牌哈希写入 Redis。
    async changePassword(payload: ChangePasswordPayload): Promise<{ success: true }> {
        const oldPassword = payload.oldPassword?.trim();
        const newPassword = payload.newPassword?.trim();
        if (!oldPassword) {
            throw new BadRequestException('oldPassword is required');
        }
        if (!newPassword) {
            throw new BadRequestException('newPassword is required');
        }
        if (oldPassword === newPassword) {
            throw new BadRequestException('newPassword must be different from oldPassword');
        }

        const account = await this.findEntityByIdOrThrow(payload.accountId);
        if (!this.verifyPassword(oldPassword, account.passwordHash)) {
            throw new UnauthorizedException('oldPassword is invalid');
        }

        account.passwordHash = this.hashPassword(newPassword);
        await this.accountRepository.save(account);

        return { success: true };
    }

    private async issueTokenPair(userId: string, sessionId: string): Promise<TokenPair> {
        const tokenPair = this.tokenService.signTokenPair(userId, sessionId);

        await this.redis.set(
            this.refreshTokenKey(sessionId),
            this.hashToken(tokenPair.refreshToken),
            'EX',
            this.tokenConfig.refreshExpiresInSeconds,
        );

        return tokenPair;
    }

    // 生成刷新令牌在 Redis 中的缓存键。
    private refreshTokenKey(sessionId: string): string {
        return `${this.tokenConfig.refreshTokenKeyPrefix}:${sessionId}`;
    }

    // 计算令牌的 SHA-256 哈希，避免在 Redis 中保存明文刷新令牌。
    private hashToken(token: string): string {
        return createHash('sha256').update(token).digest('hex');
    }

    // 查找账号，不存在时按当前登录密码创建新账号。
    private async findOrCreateAccount(username: string, password: string): Promise<AccountEntity> {
        const account = await this.findEntityByUsername(username);
        if (account) {
            return account;
        }

        try {
            return await this.accountRepository.save(
                this.accountRepository.create({
                    username,
                    passwordHash: this.hashPassword(password),
                    nickname: username,
                    status: AccountStatus.ENABLED,
                }),
            );
        } catch (error) {
            if (this.isUniqueViolation(error)) {
                return this.findEntityByUsernameOrThrow(username);
            }

            throw error;
        }
    }

    // 使用 scrypt 生成密码哈希。
    private hashPassword(password: string): string {
        const salt = randomBytes(16).toString('hex');
        const derivedKey = scryptSync(password, salt, 64).toString('hex');

        return `scrypt:${salt}:${derivedKey}`;
    }

    // 校验明文密码是否匹配保存的 scrypt 哈希。
    private verifyPassword(password: string, passwordHash: string): boolean {
        const [algorithm, salt, savedKey] = passwordHash.split(':');
        if (algorithm !== 'scrypt' || !salt || !savedKey) {
            return false;
        }

        const derivedKey = scryptSync(password, salt, 64);
        const savedKeyBuffer = Buffer.from(savedKey, 'hex');

        return savedKeyBuffer.length === derivedKey.length && timingSafeEqual(savedKeyBuffer, derivedKey);
    }

    // 清理可选文本字段，空字符串按未绑定处理。
    private normalizeNullableText(value: string | null, fieldName: string): string | null {
        if (value === null) {
            return null;
        }

        if (typeof value !== 'string') {
            throw new BadRequestException(`${fieldName} must be a string or null`);
        }

        return value.trim() || null;
    }

    // 根据账号 ID 查询账号视图，查不到时抛出业务异常。
    private async findByIdOrThrow(accountId: string): Promise<AccountView> {
        return this.toView(await this.findEntityByIdOrThrow(accountId));
    }

    private async findEntityByUsername(username: string): Promise<AccountEntity | null> {
        return this.accountRepository.findOne({
            where: { username },
            withDeleted: false,
        });
    }

    private async findEntityByUsernameOrThrow(username: string): Promise<AccountEntity> {
        const account = await this.findEntityByUsername(username);
        if (!account) {
            throw new BadRequestException('account not found');
        }

        return account;
    }

    // 根据账号 ID 查询账号实体，供需要修改实体的内部方法复用。
    private async findEntityByIdOrThrow(accountId: string): Promise<AccountEntity> {
        const account = await this.accountRepository.findOne({
            where: { id: accountId },
            withDeleted: false,
        });

        if (!account) {
            throw new BadRequestException('account not found');
        }

        return account;
    }

    // 将数据库实体转换为服务对外返回的账号视图。
    private async findEntityByIdForAuth(accountId: string): Promise<AccountEntity> {
        const account = await this.accountRepository.findOne({
            where: { id: accountId },
            withDeleted: false,
        });

        if (!account) {
            throw new UnauthorizedException('account is invalid');
        }

        return account;
    }

    private toView(account: AccountEntity): AccountView {
        return {
            id: account.id,
            username: account.username,
            nickname: account.nickname,
            phone: this.maskMiddleText(account.phone),
            email: this.maskEmail(account.email),
            avatarUrl: account.avatarUrl,
            status: account.status,
            realName: account.realName,
            idCardNo: this.maskMiddleText(account.idCardNo),
            realNameVerifiedAt: account.realNameVerifiedAt,
            banReason: account.banReason,
            bannedAt: account.bannedAt,
            deviceInfo: account.deviceInfo,
            deviceUpdatedAt: account.deviceUpdatedAt,
        };
    }

    // 判断数据库错误是否为唯一键冲突。
    private isUniqueViolation(error: unknown): boolean {
        return error instanceof QueryFailedError && typeof error.driverError === 'object' && error.driverError !== null
            ? (error.driverError as { code?: string }).code === '23505'
            : false;
    }

    private maskMiddleText(value: string | null, prefixLength = 3, suffixLength = 4): string | null {
        if (!value) {
            return value;
        }

        if (value.length <= prefixLength + suffixLength) {
            return value.length <= 2 ? '*'.repeat(value.length) : `${value.slice(0, 1)}***${value.slice(-1)}`;
        }

        return `${value.slice(0, prefixLength)}***${value.slice(-suffixLength)}`;
    }

    private maskEmail(value: string | null): string | null {
        if (!value) {
            return value;
        }

        const [localPart, domain] = value.split('@');
        if (!localPart || !domain) {
            return this.maskMiddleText(value);
        }

        return `${this.maskMiddleText(localPart, 2, 1)}@${domain}`;
    }
}
