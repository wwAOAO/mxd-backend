import {
    Column,
    CreateDateColumn,
    DeleteDateColumn,
    Entity,
    Index,
    JoinColumn,
    ManyToOne,
    OneToMany,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from 'typeorm';
import { RoleEntity } from './role.entity';
import { SkillEntity } from './skill.entity';

@Entity('job')
@Index(['roleId', 'code'], { unique: true })
export class JobEntity {
    // 玩家职业主键 ID。
    @PrimaryGeneratedColumn('uuid', { comment: '玩家职业主键 ID' })
    id!: string;

    // 所属角色 ID，关联 role 表。
    @Index()
    @Column({ name: 'role_id', type: 'uuid', comment: '所属角色 ID' })
    roleId!: string;

    // 该玩家职业所属角色实体。
    @ManyToOne(() => RoleEntity, (role) => role.jobs, {
        nullable: false,
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'role_id' })
    role!: RoleEntity;

    // 职业编码，用于标识玩家拥有的是哪个职业。
    @Column({ type: 'varchar', length: 64, comment: '职业编码' })
    code!: string;

    // 职业显示名称。
    @Column({ type: 'varchar', length: 64, comment: '职业名称' })
    name!: string;

    // 玩家该职业等级。
    @Column({ type: 'int', default: 1, comment: '职业等级' })
    level!: number;

    // 玩家该职业当前可用技能点。
    @Column({ name: 'skill_point', type: 'int', default: 0, comment: '职业可用技能点' })
    skillPoint!: number;

    // 玩家在该职业下已学习的技能列表。
    @OneToMany(() => SkillEntity, (skill) => skill.job)
    skills!: SkillEntity[];

    // 玩家获得该职业的时间。
    @CreateDateColumn({ name: 'created_at', type: 'timestamptz', comment: '获得职业时间' })
    createdAt!: Date;

    // 玩家职业数据最近更新时间。
    @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz', comment: '最近更新时间' })
    updatedAt!: Date;

    // 软删除时间，非空表示该玩家职业已删除。
    @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true, comment: '软删除时间' })
    deletedAt!: Date | null;
}
