import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService, ConfigType } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import redisConfig from './common/config/redis-config';
import postgresConfig from './common/config/postgres-config';
import grpcConfig from './common/config/grpc-config';
import expLevelUpConfig from './common/config/exp-levelup.config';
import { ChatModule } from './chat/chat.module';
import tokenConfig from './common/config/token-config';
import { GateModule } from './gate/gate.module';
import { AccountModule } from './account/account.module';
import { RedisModule } from '@nestjs-modules/ioredis';
import { BullModule } from '@nestjs/bull';
import { TypeOrmModule } from '@nestjs/typeorm';
import { addTransactionalDataSource, getDataSourceByName } from 'typeorm-transactional';
import { DataSource, DataSourceOptions } from 'typeorm';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { AllExceptionFilter } from './common/filters/all-exception.filter';
import { LockModule } from './lock/lock.module';
import validationPipeConfig from './common/config/validation-pipe-config';
import { ResponseInterceptor } from './common/interceptor/response.interceptor';
import { RoleModule } from './role/role.module';

//全局过滤器：过滤http异常
const AllExceptFilter = {
    provide: APP_FILTER,
    useClass: AllExceptionFilter,
};

//全局拦截器：统一返回数据，解除任务锁
const ResponseInter = {
    provide: APP_INTERCEPTOR,
    useClass: ResponseInterceptor,
};

//消息队列
const BullClientModule = BullModule.forRootAsync({
    imports: [ConfigModule],
    useFactory: (configService: ConfigService) => ({
        redis: configService.getOrThrow<ConfigType<typeof redisConfig>>('redis-config'),
    }),
    inject: [ConfigService],
});

//配置
export const ConfigClientModule = ConfigModule.forRoot({
    isGlobal: true,
    load: [redisConfig, postgresConfig, grpcConfig, expLevelUpConfig, tokenConfig, validationPipeConfig],
});

//redis
const RedisClientModule = RedisModule.forRootAsync({
    imports: [ConfigModule],
    useFactory: (configService: ConfigService) => ({
        type: 'single',
        options: configService.getOrThrow<ConfigType<typeof redisConfig>>('redis-config'),
    }),
    inject: [ConfigService],
});

//postgres
const PostgresClientModule = TypeOrmModule.forRootAsync({
    imports: [ConfigModule],
    useFactory: (configService: ConfigService) => ({
        ...configService.getOrThrow<ConfigType<typeof postgresConfig>>('postgres-config'),
    }),
    inject: [ConfigService],
    dataSourceFactory(options?: DataSourceOptions): Promise<DataSource> {
        if (!options) {
            throw new Error('Postgres configuration is missing.');
        }

        return Promise.resolve(getDataSourceByName('default') || addTransactionalDataSource(new DataSource(options)));
    },
});

@Module({
    imports: [
        ConfigClientModule,
        RedisClientModule,
        BullClientModule,
        PostgresClientModule,
        LockModule,
        AccountModule,
        RoleModule,
        ChatModule,
        GateModule,
    ],
    controllers: [AppController],
    providers: [AppService, AllExceptFilter, ResponseInter],
})
export class AppModule {}
