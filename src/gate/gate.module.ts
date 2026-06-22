import { Module, Provider } from '@nestjs/common';
import { ConfigService, ConfigType } from '@nestjs/config';
import { ClientProxyFactory, RedisOptions, Transport } from '@nestjs/microservices';
import { ACCOUNT_MICRO } from '../account/micro/account-micro';
import { GateAccountController } from './account/gate-account.controller';
import { GateRoleController } from './role/gate-role.controller';
import { GateService } from './gate.service';
import { AccessTokenGuard } from './guards/access-token.guard';
import redisConfig from '../common/config/redis-config';
import { ROLE_MICRO } from '../role/micro/role-micro';

const AccountMicroRedis: Provider = {
    provide: ACCOUNT_MICRO.NAME,
    useFactory: (configService: ConfigService) => {
        const redisOptions = configService.getOrThrow<ConfigType<typeof redisConfig>>('redis-config');
        const clientOptions: RedisOptions = {
            transport: Transport.REDIS,
            options: {
                host: redisOptions.host,
                port: redisOptions.port,
                username: redisOptions.username,
                password: redisOptions.password,
                db: redisOptions.db,
            },
        };

        return ClientProxyFactory.create(clientOptions);
    },
    inject: [ConfigService],
};

const RoleMicroRedis: Provider = {
    provide: ROLE_MICRO.NAME,
    useFactory: (configService: ConfigService) => {
        const redisOptions = configService.getOrThrow<ConfigType<typeof redisConfig>>('redis-config');
        const clientOptions: RedisOptions = {
            transport: Transport.REDIS,
            options: {
                host: redisOptions.host,
                port: redisOptions.port,
                username: redisOptions.username,
                password: redisOptions.password,
                db: redisOptions.db,
            },
        };

        return ClientProxyFactory.create(clientOptions);
    },
    inject: [ConfigService],
};

@Module({
    controllers: [GateAccountController, GateRoleController],
    providers: [AccountMicroRedis, RoleMicroRedis, GateService, AccessTokenGuard],
    exports: [AccessTokenGuard, GateService],
})
export class GateModule {}
