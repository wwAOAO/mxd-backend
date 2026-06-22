import { registerAs } from '@nestjs/config';

export interface TokenConfig {
    accessSecret: string;
    refreshSecret: string;
    accessExpiresInSeconds: number;
    refreshExpiresInSeconds: number;
    refreshTokenKeyPrefix: string;
}

const toNumber = (value: string | undefined, fallback: number): number => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export default registerAs('token-config', (): TokenConfig => {
    const nodeEnv = process.env['NODE_ENV'] || 'dev';
    const defaultAccessSecret = nodeEnv === 'prod' ? '' : 'mxd-dev-access-secret';
    const defaultRefreshSecret = nodeEnv === 'prod' ? '' : 'mxd-dev-refresh-secret';

    return {
        accessSecret: process.env['ACCESS_TOKEN_SECRET'] || defaultAccessSecret,
        refreshSecret: process.env['REFRESH_TOKEN_SECRET'] || defaultRefreshSecret,
        accessExpiresInSeconds: toNumber(process.env['ACCESS_TOKEN_EXPIRES_IN_SECONDS'], 15 * 60),
        refreshExpiresInSeconds: toNumber(process.env['REFRESH_TOKEN_EXPIRES_IN_SECONDS'], 30 * 24 * 60 * 60),
        refreshTokenKeyPrefix: process.env['REFRESH_TOKEN_KEY_PREFIX'] || 'gate:refresh',
    };
});
