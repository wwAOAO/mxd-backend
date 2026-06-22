import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { throwError } from 'rxjs';
import { CannotCreateEntityIdMapError, EntityNotFoundError, QueryFailedError, TypeORMError } from 'typeorm';
import { SQL_ERR_STATUS } from '../const/err-code';

interface ErrorResponseBody {
    message?: unknown;
    error?: unknown;
}

interface SerializedRpcException {
    statusCode: number;
    message: unknown;
    error: string;
}

@Catch()
export class RpcExceptionFilter implements ExceptionFilter {
    private readonly logger = new Logger(RpcExceptionFilter.name);

    catch(exception: unknown, _host: ArgumentsHost) {
        const error = this.toSerializedRpcException(exception);

        if (error.statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
            this.logger.error(exception);
        }

        return throwError(() => error);
    }

    private toSerializedRpcException(exception: unknown): SerializedRpcException {
        if (exception instanceof RpcException) {
            return normalizeRpcException(exception.getError());
        }

        if (exception instanceof HttpException) {
            const response = exception.getResponse();

            return {
                statusCode: exception.getStatus(),
                message: getHttpExceptionMessage(response),
                error: getHttpExceptionError(response) ?? exception.name,
            };
        }

        if (exception instanceof TypeORMError) {
            const { statusCode, message } = getTypeOrmErrorResponse(exception);

            return {
                statusCode,
                message,
                error: exception.name,
            };
        }

        return {
            statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
            message: 'Internal server error',
            error: exception instanceof Error ? exception.name : 'UnknownError',
        };
    }
}

function normalizeRpcException(error: unknown): SerializedRpcException {
    if (typeof error === 'object' && error !== null) {
        const body = error as Partial<SerializedRpcException>;

        if (typeof body.statusCode === 'number') {
            return {
                statusCode: body.statusCode,
                message: body.message ?? 'Request failed',
                error: typeof body.error === 'string' ? body.error : 'RpcException',
            };
        }
    }

    return {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: typeof error === 'string' ? error : 'Internal server error',
        error: 'RpcException',
    };
}

function getHttpExceptionMessage(response: string | object): unknown {
    if (typeof response !== 'object' || response === null) {
        return response;
    }

    const body = response as ErrorResponseBody;
    return body.message ?? response;
}

function getHttpExceptionError(response: string | object): string | undefined {
    if (typeof response !== 'object' || response === null) {
        return undefined;
    }

    const error = (response as ErrorResponseBody).error;
    return typeof error === 'string' ? error : undefined;
}

function getTypeOrmErrorResponse(exception: TypeORMError): { statusCode: number; message: unknown } {
    switch (exception.constructor) {
        case QueryFailedError: {
            let statusCode = SQL_ERR_STATUS.DEFAULT;
            let message = exception.message;

            if (message.includes('for key')) {
                statusCode = SQL_ERR_STATUS.KEY_REPEAT;
                message = 'Duplicate key value exists, please check the parameters.';
            } else if (message.includes('too long')) {
                statusCode = SQL_ERR_STATUS.VALUE_TOO_LANG;
                message = 'Parameter value is too long, please check the parameters.';
            }

            return { statusCode, message };
        }
        case EntityNotFoundError:
            return { statusCode: SQL_ERR_STATUS.ENTITY_NOT_FOUND, message: (exception as EntityNotFoundError).message };
        case CannotCreateEntityIdMapError:
            return { statusCode: SQL_ERR_STATUS.CANNOT_CREATE_ENTITY, message: exception.message };
        default:
            return { statusCode: SQL_ERR_STATUS.DEFAULT, message: 'SQL_ERR' };
    }
}
