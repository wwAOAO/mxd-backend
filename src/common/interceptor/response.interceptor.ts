import { CallHandler, ExecutionContext, HttpStatus, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { LockService } from '../../lock/lock.service';

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
    private readonly logger = new Logger(ResponseInterceptor.name);
    private readonly white = '\x1b[37m';
    private readonly green = '\x1b[32m';
    private readonly reset = '\x1b[0m';

    constructor(
        private lockService: LockService,
    ) {}

    intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
        //解析ExecutionContext的数据内容获取到请求体
        const ctx = context.switchToHttp();
        const req = ctx.getRequest();
        //实现数据的遍历与转变
        const calcTime = Date.now();
        return next.handle().pipe(
            map(async data => {
                //解除任务锁
                const url = req.originalUrl.split('?')[0];
                const sid = req.sessionId || req.headers.authorization;
                if (!url.includes('internal') && sid) {
                    this.lockService.unlock([`${url}_${sid}`]);
                }

                const result = {
                        statusCode: HttpStatus.OK,
                        timestamp: Date.now(),
                        path: req.originalUrl,
                        message: '请求成功',
                        data,
                    },
                    responseData: string = JSON.stringify(result),
                    time: number = Date.now() - calcTime,
                    size: number = Buffer.from(responseData, 'utf-8').byteLength / 1024;
                const logValue = (label: string, value: string) =>
                    `${this.white}${label}: ${this.green}${value}${this.reset}`;
                const logFormat =
                    `${this.green}>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>Response>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>${this.reset}\n` +
                    logValue('Request original url', req.originalUrl) +
                    '\n' +
                    logValue('Method', req.method) +
                    '\n' +
                    logValue('IP', req.ip) +
                    '\n' +
                    logValue('Time', `${time.toFixed(2)}ms`) +
                    '\n' +
                    logValue('Data size', `${size.toFixed(2)}KB`) +
                    '\n' +
                    logValue('Response data', responseData);

                this.logger.log(logFormat);
                return result;
            }),
        );
    }
}
