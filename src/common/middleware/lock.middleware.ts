import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { LOCK_TIME } from '../../lock/const/lock.const';
import { LockService } from '../../lock/lock.service';

interface SessionRequest extends Request {
    sessionId?: string;
}

@Injectable()
export class LockMiddleware implements NestMiddleware {
    private readonly logger = new Logger(LockMiddleware.name);

    constructor(private lockService: LockService) {}

    async use(req: SessionRequest, res: Response, next: NextFunction): Promise<void> {
        const url = req.originalUrl.split('?')[0];
        const sid = req.sessionId || req.headers.authorization;

        if (!url.includes('internal') && sid) {
            await this.lockService.lock([`${url}_${sid}`], LOCK_TIME);
        }

        next();
    }
}
