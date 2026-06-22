import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { TokenConfig } from '../common/config/token-config';

type TokenType = 'access' | 'refresh';

export interface TokenPayload {
    sub: string;
    sid: string;
    rid?: string;
    typ: TokenType;
    iat: number;
    exp: number;
}

export interface TokenPair {
    userId: string;
    roleId?: string;
    accessToken: string;
    refreshToken: string;
    tokenType: 'Bearer';
    expiresIn: number;
    refreshExpiresIn: number;
}

@Injectable()
export class TokenService {
    private readonly tokenConfig: TokenConfig;

    constructor(configService: ConfigService) {
        this.tokenConfig = configService.getOrThrow<TokenConfig>('token-config');
        if (!this.tokenConfig.accessSecret || !this.tokenConfig.refreshSecret) {
            throw new Error('ACCESS_TOKEN_SECRET and REFRESH_TOKEN_SECRET are required');
        }
    }

    // 签发访问令牌和刷新令牌。
    signTokenPair(userId: string, sessionId: string): TokenPair {
        return {
            userId,
            accessToken: this.sign(userId, sessionId, 'access', this.tokenConfig.accessExpiresInSeconds),
            refreshToken: this.sign(userId, sessionId, 'refresh', this.tokenConfig.refreshExpiresInSeconds),
            tokenType: 'Bearer',
            expiresIn: this.tokenConfig.accessExpiresInSeconds,
            refreshExpiresIn: this.tokenConfig.refreshExpiresInSeconds,
        };
    }

    signRoleAccessToken(
        userId: string,
        sessionId: string,
        roleId: string,
    ): Omit<TokenPair, 'refreshToken' | 'refreshExpiresIn'> {
        return {
            userId,
            roleId,
            accessToken: this.sign(userId, sessionId, 'access', this.tokenConfig.accessExpiresInSeconds, roleId),
            tokenType: 'Bearer',
            expiresIn: this.tokenConfig.accessExpiresInSeconds,
        };
    }

    // 校验访问令牌并返回令牌载荷。
    verifyAccessToken(token: string): TokenPayload {
        return this.verify(token, 'access');
    }

    // 校验刷新令牌并返回令牌载荷。
    verifyRefreshToken(token: string): TokenPayload {
        return this.verify(token, 'refresh');
    }

    // 按令牌类型和过期时间生成 JWT 字符串。
    private sign(userId: string, sessionId: string, type: TokenType, expiresInSeconds: number, roleId?: string): string {
        const now = Math.floor(Date.now() / 1000);
        const header = this.base64UrlEncode({ alg: 'HS256', typ: 'JWT' });
        const payload = this.base64UrlEncode({
            sub: userId,
            sid: sessionId,
            ...(roleId ? { rid: roleId } : {}),
            typ: type,
            iat: now,
            exp: now + expiresInSeconds,
        });
        const signature = this.signPart(`${header}.${payload}`, this.secretFor(type));

        return `${header}.${payload}.${signature}`;
    }

    // 校验令牌签名、类型和过期时间。
    private verify(token: string, expectedType: TokenType): TokenPayload {
        const [header, payload, signature] = token.split('.');
        if (!header || !payload || !signature) {
            throw new UnauthorizedException(`${expectedType} token is invalid`);
        }

        const expectedSignature = this.signPart(`${header}.${payload}`, this.secretFor(expectedType));
        if (!this.safeEqual(signature, expectedSignature)) {
            throw new UnauthorizedException(`${expectedType} token is invalid`);
        }

        const decodedPayload = this.decodePayload(payload);
        if (decodedPayload.typ !== expectedType) {
            throw new UnauthorizedException(`${expectedType} token type is invalid`);
        }
        if (decodedPayload.exp <= Math.floor(Date.now() / 1000)) {
            throw new UnauthorizedException(`${expectedType} token is expired`);
        }

        return decodedPayload;
    }

    // 解码 JWT payload 并检查必要字段。
    private decodePayload(payload: string): TokenPayload {
        try {
            const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Partial<TokenPayload>;
            if (!decoded.sub || !decoded.sid || !decoded.typ || !decoded.iat || !decoded.exp) {
                throw new Error('missing claims');
            }

            return decoded as TokenPayload;
        } catch {
            throw new UnauthorizedException('token payload is invalid');
        }
    }

    // 使用 HMAC-SHA256 为 JWT header 和 payload 生成签名。
    private signPart(value: string, secret: string): string {
        return createHmac('sha256', secret).update(value).digest('base64url');
    }

    // 根据令牌类型选择对应密钥。
    private secretFor(type: TokenType): string {
        return type === 'access' ? this.tokenConfig.accessSecret : this.tokenConfig.refreshSecret;
    }

    // 将对象序列化为 base64url 字符串。
    private base64UrlEncode(value: object): string {
        return Buffer.from(JSON.stringify(value)).toString('base64url');
    }

    // 使用定长安全比较避免签名比较泄露时序信息。
    private safeEqual(left: string, right: string): boolean {
        const leftBuffer = Buffer.from(left);
        const rightBuffer = Buffer.from(right);

        return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
    }
}
