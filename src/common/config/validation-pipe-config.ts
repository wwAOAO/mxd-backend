import { registerAs } from '@nestjs/config';
import { ValidationPipeOptions } from '@nestjs/common';

type ValidationPipeConfigMap = Record<string, ValidationPipeOptions>;

const strictPipeOptions: ValidationPipeOptions = {
    whitelist: true,
    transform: true,
    transformOptions: { enableImplicitConversion: true },
    skipMissingProperties: false,
    forbidNonWhitelisted: false,
};

export default registerAs('validation-pipe-config', (): ValidationPipeOptions => {
    const config: ValidationPipeConfigMap = {
        dev: strictPipeOptions,
        test: strictPipeOptions,
        prod: strictPipeOptions,
    };

    const nodeEnv = process.env['NODE_ENV'] || 'dev';
    return config[nodeEnv] ?? config['dev'];
});
