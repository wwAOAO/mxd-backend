import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
    private readonly logger = new Logger(LoggerMiddleware.name);

    use(req: Request, res: Response, next: NextFunction): void {
        const code = res.statusCode;
        next();

        const logFormat =
            `<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<Request<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<\n` +
            `Request original url: ${req.originalUrl}\n` +
            `Method: ${req.method}\n` +
            `IP: ${req.ip}\n` +
            `Status code: ${code}\n` +
            `Params: ${JSON.stringify(req.params)}\n` +
            `Query: ${JSON.stringify(req.query)}\n` +
            `Body: ${JSON.stringify(req.body)}`;

        if (code >= 500) {
            this.logger.error(logFormat);
        } else if (code >= 400) {
            this.logger.warn(logFormat);
        } else {
            this.logger.log(logFormat);
        }
    }
}
