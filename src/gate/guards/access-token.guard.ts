import { CanActivate, ExecutionContext, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { AuthUser } from '../../account/interface/auth-user.interface';
import { ACCOUNT_MICRO, ACCOUNT_MICRO_EVENT } from '../../account/micro/account-micro';
import { AuthRequest } from '../account/interface/auth-request.interface';

@Injectable()
export class AccessTokenGuard implements CanActivate {
    constructor(@Inject(ACCOUNT_MICRO.NAME) private readonly accountClient: ClientProxy) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest<AuthRequest>();
        const accessToken = this.extractBearerToken(request);

        try {
            request.user = await firstValueFrom(
                this.accountClient.send<AuthUser>(ACCOUNT_MICRO_EVENT.VERIFY_ACCESS_TOKEN, { accessToken }),
            );
        } catch {
            throw new UnauthorizedException('access token is invalid');
        }

        return true;
    }

    private extractBearerToken(request: AuthRequest): string {
        const authorization = request.headers.authorization;
        const [type, token] = authorization?.split(' ') ?? [];

        if (type !== 'Bearer' || !token || token === 'undefined' || token === 'null') {
            throw new UnauthorizedException('access token is required');
        }

        return token;
    }
}
