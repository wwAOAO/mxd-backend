import { IsObject } from 'class-validator';

export class UpdateDeviceInfoDto {
    @IsObject()
    deviceInfo!: Record<string, unknown>;
}
