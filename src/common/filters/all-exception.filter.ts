import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { AxiosError } from 'axios';
import { Request, Response } from 'express';
import { CannotCreateEntityIdMapError, EntityNotFoundError, QueryFailedError, TypeORMError } from 'typeorm';
import { REQUEST_FAST_ERR } from '../../lock/const/lock.const';
import { LockService } from '../../lock/lock.service';
import { SQL_ERR_STATUS } from '../const/err-code';

interface SessionRequest extends Request {
    sessionId?: string;
}

interface ErrorResponseBody {
    message?: unknown;
}

interface AxiosResponseBody {
    statusCode?: unknown;
    data?: unknown;
}

interface SerializedHttpException {
    statusCode?: unknown;
    message?: unknown;
    error?: unknown;
}

@Catch()
export class AllExceptionFilter implements ExceptionFilter {
    private readonly logger = new Logger(AllExceptionFilter.name);
    private readonly white = '\x1b[37m';
    private readonly red = '\x1b[31m';
    private readonly reset = '\x1b[0m';

    constructor(private lockService: LockService) {}

    catch(exception: unknown, host: ArgumentsHost): void {
        const ctx = host.switchToHttp();
        const res = ctx.getResponse<Response>();
        const req = ctx.getRequest<SessionRequest>();
        let data: unknown;
        let status: number;

        if (exception instanceof HttpException) {
            status = exception.getStatus();
            data = getHttpExceptionMessage(exception.getResponse());
        } else if (exception instanceof TypeORMError) {
            ({ status, data } = getTypeOrmErrorResponse(exception));
        } else if (exception instanceof AxiosError) {
            const responseData = getAxiosResponseData(exception.response?.data);
            status = responseData.statusCode ?? HttpStatus.INTERNAL_SERVER_ERROR;
            data = responseData.data ?? 'Request failed';
        } else if (isSerializedHttpException(exception)) {
            status = exception.statusCode;
            data = exception.message ?? exception.error ?? 'Request failed';
        } else {
            status = HttpStatus.INTERNAL_SERVER_ERROR;
            data = exception instanceof Error ? exception.constructor.name : 'UnknownError';
        }

        const shouldLogError = status !== HttpStatus.NOT_FOUND;
        const msgLog = {
            statusCode: status,
            timestamp: Date.now(),
            path: req.originalUrl,
            message: getExceptionName(exception),
            data,
        };
        const logValue = (label: string, value: unknown) =>
            `${this.white}${label}: ${this.red}${String(value)}${this.reset}`;
        const logFormat =
            `${this.red}>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>Response>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>${this.reset}\n` +
            logValue('Request original url', req.originalUrl) +
            '\n' +
            logValue('Method', req.method) +
            '\n' +
            logValue('IP', req.ip) +
            '\n' +
            logValue('Status code', status) +
            '\n' +
            logValue('Response', JSON.stringify(msgLog));

        if (shouldLogError) {
            this.logger.error(exception);
            this.logger.error(logFormat);
        }
        res.status(status).json(msgLog);

        if (data !== REQUEST_FAST_ERR) {
            const url = req.originalUrl.split('?')[0];
            const sid = req.sessionId || req.headers.authorization;
            if (!url.includes('internal') && sid) {
                void this.lockService.unlock([`${url}_${sid}`]);
            }
        }
    }
}

function isSerializedHttpException(exception: unknown): exception is SerializedHttpException & { statusCode: number } {
    if (typeof exception !== 'object' || exception === null) {
        return false;
    }

    const body = exception as SerializedHttpException;
    return typeof body.statusCode === 'number';
}

function getExceptionName(exception: unknown): string {
    if (exception instanceof Error) {
        return exception.name;
    }

    if (isSerializedHttpException(exception) && typeof exception.error === 'string') {
        return exception.error;
    }

    return 'Request failed';
}

function getHttpExceptionMessage(response: string | object): unknown {
    if (typeof response !== 'object' || response === null) {
        return response;
    }

    const body = response as ErrorResponseBody;
    return body.message ?? response;
}

function getTypeOrmErrorResponse(exception: TypeORMError): { status: number; data: unknown } {
    switch (exception.constructor) {
        case QueryFailedError: {
            let status = SQL_ERR_STATUS.DEFAULT;
            let data = exception.message;
            if (data.includes('for key')) {
                status = SQL_ERR_STATUS.KEY_REPEAT;
                data = 'Duplicate key value exists, please check the parameters.';
            } else if (data.includes('too long')) {
                status = SQL_ERR_STATUS.VALUE_TOO_LANG;
                data = 'Parameter value is too long, please check the parameters.';
            }
            return { status, data };
        }
        case EntityNotFoundError:
            return { status: SQL_ERR_STATUS.ENTITY_NOT_FOUND, data: (exception as EntityNotFoundError).message };
        case CannotCreateEntityIdMapError:
            return { status: SQL_ERR_STATUS.CANNOT_CREATE_ENTITY, data: exception.message };
        default:
            return { status: SQL_ERR_STATUS.DEFAULT, data: 'SQL_ERR' };
    }
}

function getAxiosResponseData(data: unknown): { statusCode?: number; data?: unknown } {
    if (typeof data !== 'object' || data === null) {
        return {};
    }

    const body = data as AxiosResponseBody;
    return {
        statusCode: typeof body.statusCode === 'number' ? body.statusCode : undefined,
        data: body.data,
    };
}
