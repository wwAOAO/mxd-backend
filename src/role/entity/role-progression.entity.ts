import {
    Column,
    CreateDateColumn,
    DeleteDateColumn,
    Entity,
    Index,
    JoinColumn,
    OneToOne,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from 'typeorm';
import { RoleEntity } from './role.entity';

@Entity('role_progression')
export class RoleProgressionEntity {
    // 角色成长点数主键 ID。
    @PrimaryGeneratedColumn('uuid', { comment: '角色成长点数主键 ID' })
    id!: string;

    // 所属角色 ID，关联 role 表。
    @Index({ unique: true })
    @Column({ name: 'role_id', type: 'uuid', comment: '所属角色 ID' })
    roleId!: string;

    // 成长点数所属角色实体。
    @OneToOne(() => RoleEntity, (role) => role.progression, {
        nullable: false,
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'role_id' })
    role!: RoleEntity;

    // 当前可用属性点，用于分配给力量、智力、敏捷、幸运。
    @Column({ type: 'int', default: 0, comment: '当前可用属性点' })
    ap!: number;

    // 当前可用技能点，用于分配给技能。
    @Column({ type: 'int', default: 0, comment: '当前可用技能点' })
    sp!: number;

    // 历史获取属性点总数。
    @Column({ name: 'total_ap', type: 'int', default: 0, comment: '历史获取属性点总数' })
    totalAp!: number;

    // 历史获取技能点总数。
    @Column({ name: 'total_sp', type: 'int', default: 0, comment: '历史获取技能点总数' })
    totalSp!: number;

    // 角色成长点数创建时间。
    @CreateDateColumn({ name: 'created_at', type: 'timestamptz', comment: '创建时间' })
    createdAt!: Date;

    // 角色成长点数最近更新时间。
    @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz', comment: '最近更新时间' })
    updatedAt!: Date;

    // 软删除时间，非空表示角色成长点数已删除。
    @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true, comment: '软删除时间' })
    deletedAt!: Date | null;
}
