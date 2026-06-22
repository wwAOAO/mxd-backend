import { IsNotEmpty, IsString } from 'class-validator';

export class VerifyRealNameDto {
    @IsString()
    @IsNotEmpty()
    realName!: string;

    @IsString()
    @IsNotEmpty()
    idCardNo!: string;
}
