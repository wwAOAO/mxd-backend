import { IsOptional, IsString } from 'class-validator';

export class BanAccountDto {
    @IsOptional()
    @IsString()
    reason?: string;
}
