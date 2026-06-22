import { Body, Controller, Param, Patch } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AddRoleExpPayload } from './interface/add-role-exp-payload.interface';
import { CreateRolePayload } from './interface/create-role-payload.interface';
import { RoleStatRollView } from './interface/role-stat-roll-view.interface';
import { RoleView } from './interface/role-view.interface';
import { ROLE_MICRO_EVENT } from './micro/role-micro';
import { RoleService } from './role.service';

@Controller()
export class RoleController {
    constructor(private readonly roleService: RoleService) {}

    @MessagePattern(ROLE_MICRO_EVENT.CREATE_ROLE)
    createRole(@Payload() payload: CreateRolePayload): Promise<RoleView> {
        return this.roleService.createRole(payload);
    }

    @MessagePattern(ROLE_MICRO_EVENT.ROLL_CREATE_ROLE_STAT)
    rollCreateRoleStat(@Payload() payload: { accountId: string }): RoleStatRollView {
        return this.roleService.rollCreateRoleStat(payload.accountId);
    }

    @MessagePattern(ROLE_MICRO_EVENT.LIST_ACCOUNT_ROLES)
    listAccountRoles(@Payload() payload: { accountId: string }): Promise<RoleView[]> {
        return this.roleService.listAccountRoles(payload.accountId);
    }

    @MessagePattern(ROLE_MICRO_EVENT.GET_ACCOUNT_ROLE)
    getAccountRole(@Payload() payload: { accountId: string; roleId: string }): Promise<RoleView> {
        return this.roleService.getAccountRole(payload.accountId, payload.roleId);
    }

    @Patch('role/:roleId/exp')
    addRoleExp(@Param('roleId') roleId: string, @Body() payload: AddRoleExpPayload): Promise<RoleView> {
        return this.roleService.addRoleExp(roleId, payload);
    }

}
