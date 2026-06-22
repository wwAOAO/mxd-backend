import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JobEntity } from './entity/job.entity';
import { RoleProgressionEntity } from './entity/role-progression.entity';
import { RoleEntity } from './entity/role.entity';
import { RoleStatEntity } from './entity/role-stat.entity';
import { SkillEntity } from './entity/skill.entity';
import { RoleController } from './role.controller';
import { RoleGrpcController } from './role-grpc.controller';
import { RoleService } from './role.service';

@Module({
    imports: [TypeOrmModule.forFeature([RoleEntity, RoleStatEntity, RoleProgressionEntity, JobEntity, SkillEntity])],
    controllers: [RoleController, RoleGrpcController],
    providers: [RoleService],
    exports: [RoleService],
})
export class RoleModule {}
