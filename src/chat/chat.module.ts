import { Module, Provider } from '@nestjs/common';
import { ConfigService, ConfigType } from '@nestjs/config';
import { CHAT_MICRO } from './micro/chat-micro';
import { ClientProxyFactory, RedisOptions, Transport } from '@nestjs/microservices';
import redisConfig from '../common/config/redis-config';

const MicroRedis: Provider = {
    provide: CHAT_MICRO.NAME,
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
    imports: [],
    controllers: [],
    providers: [MicroRedis],
    exports: [MicroRedis],
})
export class ChatModule {}
