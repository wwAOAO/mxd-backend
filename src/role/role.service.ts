import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExpLevelUpConfig } from '../common/config/exp-levelup.config';
import { RoleEntity } from './entity/role.entity';
import { RoleProgressionEntity } from './entity/role-progression.entity';
import { RoleStatEntity } from './entity/role-stat.entity';
import { AddRoleExpPayload } from './interface/add-role-exp-payload.interface';
import { CreateRolePayload } from './interface/create-role-payload.interface';
import { RoleStatRollView } from './interface/role-stat-roll-view.interface';
import { RoleView } from './interface/role-view.interface';

@Injectable()
export class RoleService {
    private readonly createRoleStatRolls = new Map<string, RoleStatRollView>();

    constructor(
        @InjectRepository(RoleEntity) private readonly roleRepository: Repository<RoleEntity>,
        @InjectRepository(RoleStatEntity) private readonly roleStatRepository: Repository<RoleStatEntity>,
        @InjectRepository(RoleProgressionEntity)
        private readonly roleProgressionRepository: Repository<RoleProgressionEntity>,
        private readonly configService: ConfigService,
    ) {}

    //创建角色
    async createRole(payload: CreateRolePayload): Promise<RoleView> {
        if (!payload.accountId?.trim()) {
            throw new BadRequestException('accountId is required');
        }
        if (!payload.nickname?.trim()) {
            throw new BadRequestException('nickname is required');
        }
        const stat = this.consumeCreateRoleStatRoll(payload.accountId);

        const role = await this.roleRepository.save(
            this.roleRepository.create({
                accountId: payload.accountId,
                nickname: payload.nickname.trim(),
                level: payload.level ?? 1,
                exp: payload.exp ?? '0',
                mapId: payload.mapId ?? 0,
                x: payload.x ?? 0,
                y: payload.y ?? 0,
            }),
        );
        role.stat = await this.roleStatRepository.save(
            this.roleStatRepository.create({
                roleId: role.id,
                ...stat,
            }),
        );
        role.progression = await this.roleProgressionRepository.save(
            this.roleProgressionRepository.create({ roleId: role.id }),
        );

        return this.toView(role);
    }

    rollCreateRoleStat(accountId: string): RoleStatRollView {
        if (!accountId?.trim()) {
            throw new BadRequestException('accountId is required');
        }

        const stat = this.rollInitialStat();
        this.createRoleStatRolls.set(accountId, stat);
        return stat;
    }

    //角色列表
    async listAccountRoles(accountId: string): Promise<RoleView[]> {
        if (!accountId?.trim()) {
            throw new BadRequestException('accountId is required');
        }

        const roles = await this.roleRepository.find({
            where: { accountId },
            relations: { stat: true, progression: true },
            order: { createdAt: 'ASC' },
            withDeleted: false,
        });

        return roles.map((role) => this.toView(role));
    }

    //获取角色详情
    async getAccountRole(accountId: string, roleId: string): Promise<RoleView> {
        if (!accountId?.trim()) {
            throw new BadRequestException('accountId is required');
        }
        if (!roleId?.trim()) {
            throw new BadRequestException('roleId is required');
        }

        const role = await this.roleRepository.findOne({
            where: { id: roleId, accountId },
            relations: { stat: true, progression: true },
            withDeleted: false,
        });
        if (!role) {
            throw new NotFoundException('role not found');
        }

        return this.toView(role);
    }

    //给角色增加exp
    async addRoleExp(roleId: string, payload: AddRoleExpPayload): Promise<RoleView> {
        if (!roleId?.trim()) {
            throw new BadRequestException('roleId is required');
        }

        const addExp = this.parsePositiveBigInt(payload.exp, 'exp');
        const role = await this.findRoleByIdOrThrow(roleId);
        role.exp = this.applyRoleLevelUp(role, BigInt(role.exp) + addExp).toString();
        if (role.progression) {
            await this.roleProgressionRepository.save(role.progression);
        }

        return this.toView(await this.roleRepository.save(role));
    }

    //角色升级
    private applyRoleLevelUp(role: RoleEntity, currentExp: bigint): bigint {
        while (currentExp >= this.getLevelUpRequiredExp(role.level)) {
            currentExp -= this.getLevelUpRequiredExp(role.level);
            role.level += 1;
            this.addLevelUpPoint(role);
        }

        return currentExp;
    }

    private addLevelUpPoint(role: RoleEntity): void {
        if (!role.progression) {
            return;
        }

        role.progression.ap += 5;
        role.progression.sp += 1;
        role.progression.totalAp += 5;
        role.progression.totalSp += 1;
    }

    private rollInitialStat(): Pick<RoleStatEntity, 'strength' | 'intelligence' | 'agility' | 'luck'> {
        const values = [4, 4, 4, 4];
        let remaining = 10;

        while (remaining > 0) {
            const availableIndexes = values
                .map((value, index) => ({ value, index }))
                .filter(({ value }) => value < 10)
                .map(({ index }) => index);
            const targetIndex = availableIndexes[Math.floor(Math.random() * availableIndexes.length)];
            values[targetIndex] += 1;
            remaining -= 1;
        }

        return {
            strength: values[0],
            intelligence: values[1],
            agility: values[2],
            luck: values[3],
        };
    }

    private consumeCreateRoleStatRoll(accountId: string): RoleStatRollView {
        const stat = this.createRoleStatRolls.get(accountId);
        if (!stat) {
            throw new BadRequestException('please roll role stat before creating role');
        }

        this.createRoleStatRolls.delete(accountId);
        return stat;
    }

    private async findRoleByIdOrThrow(roleId: string): Promise<RoleEntity> {
        const role = await this.roleRepository.findOne({
            where: { id: roleId },
            relations: { stat: true, progression: true },
            withDeleted: false,
        });
        if (!role) {
            throw new NotFoundException('role not found');
        }

        return role;
    }

    private parsePositiveBigInt(value: string, fieldName: string): bigint {
        if (!/^[1-9]\d*$/.test(value?.trim() ?? '')) {
            throw new BadRequestException(`${fieldName} must be a positive integer`);
        }

        return BigInt(value);
    }

    //读取配置表获取需要经验
    private getLevelUpRequiredExp(level: number): bigint {
        const config = this.configService.getOrThrow<ExpLevelUpConfig>('exp-levelup-config');
        const requiredExp = config[level];
        if (!requiredExp) {
            throw new BadRequestException(`level up exp config missing for level ${level}`);
        }

        return BigInt(requiredExp);
    }

    private toView(role: RoleEntity): RoleView {
        return {
            id: role.id,
            accountId: role.accountId,
            nickname: role.nickname,
            level: role.level,
            exp: role.exp,
            strength: role.stat?.strength ?? 0,
            intelligence: role.stat?.intelligence ?? 0,
            agility: role.stat?.agility ?? 0,
            luck: role.stat?.luck ?? 0,
            hp: role.stat?.hp ?? 0,
            mp: role.stat?.mp ?? 0,
            hpMax: role.stat?.hpMax ?? 0,
            mpMax: role.stat?.mpMax ?? 0,
            ap: role.progression?.ap ?? 0,
            sp: role.progression?.sp ?? 0,
            totalAp: role.progression?.totalAp ?? 0,
            totalSp: role.progression?.totalSp ?? 0,
            mapId: role.mapId,
            x: role.x,
            y: role.y,
            createdAt: role.createdAt,
            updatedAt: role.updatedAt,
        };
    }
}
