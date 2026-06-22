import { Body, Controller, Get, Param, Patch, Post, Put, Req, UseGuards } from '@nestjs/common';
import { BanAccountDto } from './dto/ban-account.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { UpdateDeviceInfoDto } from './dto/update-device-info.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { VerifyRealNameDto } from './dto/verify-real-name.dto';
import { AuthRequest } from './interface/auth-request.interface';
import { GateService } from '../gate.service';
import { AccessTokenGuard } from '../guards/access-token.guard';

@Controller('gate/account')
export class GateAccountController {
    constructor(private readonly gateService: GateService) {}

    // 账号登录入口：接收登录信息并交给 gate 服务转发到 account 服务处理。
    @Post('login')
    login(@Body() loginPayload: LoginDto) {
        return this.gateService.login(loginPayload);
    }

    // 刷新登录凭证：使用 refresh token 换取新的 access token 和 refresh token。
    @Post('refresh')
    refresh(@Body() refreshTokenDto: RefreshTokenDto) {
        return this.gateService.refresh(refreshTokenDto.refreshToken);
    }

    // 退出登录：依赖 access token 识别当前会话，并清理服务端 refresh token 状态。
    @UseGuards(AccessTokenGuard)
    @Post('logout')
    logout(@Req() request: AuthRequest) {
        return this.gateService.logout(request.user);
    }

    // 获取当前登录用户：返回 access token guard 解析出的账号和会话信息。
    @UseGuards(AccessTokenGuard)
    @Get('me')
    me(@Req() request: AuthRequest) {
        return request.user;
    }

    // 更新当前账号资料：账号 ID 取自 token，避免客户端越权修改其他账号。
    @UseGuards(AccessTokenGuard)
    @Get('me/profile')
    getProfile(@Req() request: AuthRequest) {
        return this.gateService.getProfile(request.user!.userId);
    }

    @UseGuards(AccessTokenGuard)
    @Patch('me/profile')
    updateProfile(@Req() request: AuthRequest, @Body() payload: UpdateProfileDto) {
        return this.gateService.updateProfile(request.user!.userId, payload);
    }

    // 当前账号实名认证：提交实名信息到 account 服务完成认证状态更新。
    @UseGuards(AccessTokenGuard)
    @Patch('me/password')
    changePassword(@Req() request: AuthRequest, @Body() payload: ChangePasswordDto) {
        return this.gateService.changePassword(request.user!.userId, payload);
    }

    @UseGuards(AccessTokenGuard)
    @Post('me/real-name')
    verifyRealName(@Req() request: AuthRequest, @Body() verifyRealNameDto: VerifyRealNameDto) {
        return this.gateService.verifyRealName(request.user!.userId, verifyRealNameDto);
    }

    // 更新当前账号设备信息：将设备上下文绑定到当前 access token 对应账号。
    @UseGuards(AccessTokenGuard)
    @Put('me/device')
    updateDeviceInfo(@Req() request: AuthRequest, @Body() updateDeviceInfoDto: UpdateDeviceInfoDto) {
        return this.gateService.updateDeviceInfo(request.user!.userId, updateDeviceInfoDto);
    }

    // 封禁指定账号：管理接口，按路径参数中的账号 ID 执行封禁。
    @UseGuards(AccessTokenGuard)
    @Post('accounts/:accountId/ban')
    ban(@Param('accountId') accountId: string, @Body() banAccountDto: BanAccountDto) {
        return this.gateService.ban(accountId, banAccountDto.reason);
    }

    // 解封指定账号：管理接口，恢复路径参数中账号的可用状态。
    @UseGuards(AccessTokenGuard)
    @Post('accounts/:accountId/unban')
    unban(@Param('accountId') accountId: string) {
        return this.gateService.unban(accountId);
    }
}
