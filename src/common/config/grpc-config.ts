import { registerAs } from '@nestjs/config';
import { join } from 'node:path';

export interface GrpcConfig {
    url: string;
    packages: string[];
    protoPaths: string[];
}

export default registerAs('grpc-config', (): GrpcConfig => {
    return {
        url: process.env['BACKEND_GRPC_ADDR'] || '0.0.0.0:50051',
        packages: ['mxd.role.v1'],
        protoPaths: [join(process.cwd(), '../mxd-proto/proto/mxd/role/v1/role.proto')],
    };
});
