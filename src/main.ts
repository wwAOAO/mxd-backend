import { NestFactory } from '@nestjs/core';
import { AppModule, ConfigClientModule } from './app.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService, ConfigType } from '@nestjs/config';
import { initializeTransactionalContext, StorageDriver } from 'typeorm-transactional';
import grpcConfig from './common/config/grpc-config';
import redisConfig from './common/config/redis-config';
import validationPipeConfig from './common/config/validation-pipe-config';
import { RpcExceptionFilter } from './common/filters/rpc-exception.filter';

async function bootstrap() {
    initializeTransactionalContext({ storageDriver: StorageDriver.AUTO });

    const app = await NestFactory.create(AppModule);
    const appContext = await NestFactory.createApplicationContext(ConfigClientModule);
    const configService = appContext.get(ConfigService);
    const redisOptions = configService.getOrThrow<ConfigType<typeof redisConfig>>('redis-config');
    const grpcOptions = configService.getOrThrow<ConfigType<typeof grpcConfig>>('grpc-config');
    const validationPipeOptions =
        configService.getOrThrow<ConfigType<typeof validationPipeConfig>>('validation-pipe-config');
    const authOptions = redisOptions.password
        ? {
              username: redisOptions.username,
              password: redisOptions.password,
          }
        : {};

    app.useGlobalPipes(new ValidationPipe(validationPipeOptions));

    const microservice = app.connectMicroservice<MicroserviceOptions>(
        {
            transport: Transport.REDIS,
            options: {
                host: redisOptions.host,
                port: redisOptions.port,
                db: redisOptions.db,
                ...authOptions,
            },
        },
        { deferInitialization: true },
    );
    microservice.useGlobalFilters(new RpcExceptionFilter());
    const grpcMicroservice = app.connectMicroservice<MicroserviceOptions>(
        {
            transport: Transport.GRPC,
            options: {
                package: grpcOptions.packages,
                protoPath: grpcOptions.protoPaths,
                url: grpcOptions.url,
            },
        },
        { deferInitialization: true },
    );
    grpcMicroservice.useGlobalFilters(new RpcExceptionFilter());

    await app.startAllMicroservices();
    await app.listen(Number(process.env['PORT'] ?? 9898));
}
void bootstrap();
