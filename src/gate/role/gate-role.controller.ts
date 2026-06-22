import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { AuthRequest } from '../account/interface/auth-request.interface';
import { GateService } from '../gate.service';
import { AccessTokenGuard } from '../guards/access-token.guard';
import { CreateRoleDto } from './dto/create-role.dto';

@Controller('gate/role')
export class GateRoleController {
    constructor(private readonly gateService: GateService) {}

    @UseGuards(AccessTokenGuard)
    @Post('me/roles')
    createRole(@Req() request: AuthRequest, @Body() payload: CreateRoleDto) {
        return this.gateService.createRole(request.user!.userId, payload);
    }

    @UseGuards(AccessTokenGuard)
    @Get('me/roles/stat-roll')
    rollCreateRoleStat(@Req() request: AuthRequest) {
        return this.gateService.rollCreateRoleStat(request.user!.userId);
    }

    @UseGuards(AccessTokenGuard)
    @Get('me/roles')
    listAccountRoles(@Req() request: AuthRequest) {
        return this.gateService.listAccountRoles(request.user!.userId);
    }

    @UseGuards(AccessTokenGuard)
    @Post('me/roles/:roleId/login')
    loginRole(@Req() request: AuthRequest, @Param('roleId') roleId: string) {
        return this.gateService.loginRole(request.user!, roleId);
    }
}
