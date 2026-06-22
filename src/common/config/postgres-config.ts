import { registerAs } from '@nestjs/config';
import { join } from 'path';
import { DataSourceOptions } from 'typeorm';

export type PostgresConfig = DataSourceOptions;

type PostgresConfigMap = Record<string, PostgresConfig>;

const poolOptions = {
    max: 20,
    min: 4,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
    statement_timeout: 30000,
    maxUses: 7500,
    decimalNumbers: true,
};

const createPostgresConfig = (synchronize: boolean): PostgresConfig => ({
    type: 'postgres',
    host: '127.0.0.1',
    port: 5432,
    username: 'postgres',
    password: '123456',
    database: 'mxd',
    entities: [join(__dirname, '../../**/*.entity{.ts,.js}')],
    synchronize,
    extra: poolOptions,
});

export default registerAs('postgres-config', (): PostgresConfig => {
    const config: PostgresConfigMap = {
        dev: createPostgresConfig(true),
        test: createPostgresConfig(true),
        prod: createPostgresConfig(false),
    };

    const nodeEnv = process.env['NODE_ENV'] || 'dev';
    return config[nodeEnv] ?? config['dev'];
});
