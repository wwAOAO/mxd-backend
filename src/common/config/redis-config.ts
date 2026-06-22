import { registerAs } from '@nestjs/config';

export interface RedisConfig {
    host: string;
    port: number;
    username: string;
    password: string;
    db: number;
}

type RedisConfigMap = Record<string, RedisConfig>;

export default registerAs('redis-config', (): RedisConfig => {
    const config: RedisConfigMap = {
        dev: {
            host: '127.0.0.1',
            port: 6379,
            username: 'fqc',
            password: '123456',
            db: 0,
        },
        test: {
            host: '192.168.0.10',
            port: 6379,
            username: 'default',
            password: 'BCzx666&777',
            db: 7,
        },
        prod: {
            host: '172.16.2.14',
            port: 6379,
            username: 'doll',
            password: 'yUPWAE3QDMuvz0QoArlUActut8VNhIlH',
            db: 0,
        },
    };

    const nodeEnv = process.env['NODE_ENV'] || 'dev';
    return config[nodeEnv] ?? config['dev'];
});
