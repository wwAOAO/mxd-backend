import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { RoleView } from './interface/role-view.interface';
import { RoleService } from './role.service';

interface GetAccountRoleGrpcRequest {
    accountId: string;
    roleId: string;
}

interface GetAccountRoleGrpcResponse extends Omit<RoleView, 'createdAt' | 'updatedAt'> {
    createdAt: string;
    updatedAt: string;
}

@Controller()
export class RoleGrpcController {
    constructor(private readonly roleService: RoleService) {}

    @GrpcMethod('RoleService', 'GetAccountRole')
    async getAccountRole(payload: GetAccountRoleGrpcRequest): Promise<GetAccountRoleGrpcResponse> {
        const role = await this.roleService.getAccountRole(payload.accountId, payload.roleId);

        return {
            ...role,
            createdAt: role.createdAt.toISOString(),
            updatedAt: role.updatedAt.toISOString(),
        };
    }
}
