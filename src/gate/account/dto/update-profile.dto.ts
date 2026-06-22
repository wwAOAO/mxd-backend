import { IsOptional, IsString, ValidateIf } from 'class-validator';

export class UpdateProfileDto {
    @IsOptional()
    @ValidateIf((_, value: unknown) => value !== null)
    @IsString()
    nickname?: string | null;

    @IsOptional()
    @ValidateIf((_, value: unknown) => value !== null)
    @IsString()
    phone?: string | null;

    @IsOptional()
    @ValidateIf((_, value: unknown) => value !== null)
    @IsString()
    email?: string | null;

    @IsOptional()
    @ValidateIf((_, value: unknown) => value !== null)
    @IsString()
    avatarUrl?: string | null;
}
