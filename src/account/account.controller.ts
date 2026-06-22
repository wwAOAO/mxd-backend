import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ACCOUNT_MICRO_EVENT } from './micro/account-micro';
import { TokenPair } from './token.service';
import { AccountService } from './account.service';
import { LoginPayload } from './interface/login-pay-load.interface';
import { AuthUser } from './interface/auth-user.interface';
import { AccountView } from './interface/account-view.interface';
import { UpdateAccountPayload } from './interface/update-account-payload.interface';
import { ChangePasswordPayload } from './interface/change-password-payload.interface';

@Controller()
export class AccountController {
    constructor(private readonly accountService: AccountService) {}

    // 账号登录：校验登录信息并签发访问令牌和刷新令牌。
    @MessagePattern(ACCOUNT_MICRO_EVENT.LOGIN)
    login(@Payload() payload: LoginPayload): Promise<TokenPair> {
        return this.accountService.login(payload);
    }

    // 刷新令牌：使用有效的刷新令牌换取新的令牌对。
    @MessagePattern(ACCOUNT_MICRO_EVENT.REFRESH_TOKEN)
    refresh(@Payload() payload: { refreshToken?: string }): Promise<TokenPair> {
        return this.accountService.refresh(payload.refreshToken);
    }

    // 账号登出：清理当前用户会话的刷新令牌缓存。
    @MessagePattern(ACCOUNT_MICRO_EVENT.LOGOUT)
    logout(@Payload() payload: { user?: AuthUser }): Promise<{ success: true }> {
        return this.accountService.logout(payload.user);
    }

    // 校验访问令牌：将有效令牌解析为认证用户信息。
    @MessagePattern(ACCOUNT_MICRO_EVENT.VERIFY_ACCESS_TOKEN)
    verifyAccessToken(@Payload() payload: { accessToken?: string }): Promise<AuthUser> {
        return this.accountService.verifyAccessToken(payload.accessToken);
    }

    @MessagePattern(ACCOUNT_MICRO_EVENT.SIGN_ROLE_ACCESS_TOKEN)
    signRoleAccessToken(
        @Payload() payload: { user?: AuthUser; roleId: string },
    ): Promise<Omit<TokenPair, 'refreshToken' | 'refreshExpiresIn'>> {
        return this.accountService.signRoleAccessToken(payload.user, payload.roleId);
    }

    // 更新账号资料：修改昵称、手机号、邮箱或头像等基础信息。
    @MessagePattern(ACCOUNT_MICRO_EVENT.GET_PROFILE)
    getProfile(@Payload() payload: { accountId: string }): Promise<AccountView> {
        return this.accountService.getProfile(payload.accountId);
    }

    @MessagePattern(ACCOUNT_MICRO_EVENT.UPDATE_PROFILE)
    updateProfile(@Payload() payload: UpdateAccountPayload): Promise<AccountView> {
        return this.accountService.updateProfile(payload);
    }

    @MessagePattern(ACCOUNT_MICRO_EVENT.CHANGE_PASSWORD)
    changePassword(@Payload() payload: ChangePasswordPayload): Promise<{ success: true }> {
        return this.accountService.changePassword(payload);
    }

    // 实名认证：写入真实姓名和证件号并标记认证通过时间。
    @MessagePattern(ACCOUNT_MICRO_EVENT.VERIFY_REAL_NAME)
    verifyRealName(
        @Payload() payload: { accountId: string; realName: string; idCardNo: string },
    ): Promise<AccountView> {
        return this.accountService.verifyRealName(payload.accountId, payload.realName, payload.idCardNo);
    }

    // 封禁账号：禁用指定账号并记录可选封禁原因。
    @MessagePattern(ACCOUNT_MICRO_EVENT.BAN)
    ban(@Payload() payload: { accountId: string; reason?: string }): Promise<AccountView> {
        return this.accountService.ban(payload.accountId, payload.reason);
    }

    // 解封账号：恢复指定账号可用状态并清空封禁信息。
    @MessagePattern(ACCOUNT_MICRO_EVENT.UNBAN)
    unban(@Payload() payload: { accountId: string }): Promise<AccountView> {
        return this.accountService.unban(payload.accountId);
    }

    // 更新设备信息：记录账号最近上报的客户端设备信息。
    @MessagePattern(ACCOUNT_MICRO_EVENT.UPDATE_DEVICE_INFO)
    updateDeviceInfo(
        @Payload() payload: { accountId: string; deviceInfo: Record<string, unknown> },
    ): Promise<AccountView> {
        return this.accountService.updateDeviceInfo(payload.accountId, payload.deviceInfo);
    }
}
