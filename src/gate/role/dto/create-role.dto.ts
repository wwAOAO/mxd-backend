import { IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateRoleDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(12)
    nickname!: string;

    @IsOptional()
    @IsInt()
    @Min(1)
    level?: number;

    @IsOptional()
    @IsInt()
    @Min(0)
    mapId?: number;

    @IsOptional()
    @IsInt()
    x?: number;

    @IsOptional()
    @IsInt()
    y?: number;
}
