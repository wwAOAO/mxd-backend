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

@Entity('role_stat')
export class RoleStatEntity {
    // 角色属性主键 ID。
    @PrimaryGeneratedColumn('uuid', { comment: '角色属性主键 ID' })
    id!: string;

    // 所属角色 ID，关联 role 表。
    @Index({ unique: true })
    @Column({ name: 'role_id', type: 'uuid', comment: '所属角色 ID' })
    roleId!: string;

    // 属性所属角色实体。
    @OneToOne(() => RoleEntity, role => role.stat, {
        nullable: false,
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'role_id' })
    role!: RoleEntity;

    // 角色力量属性。
    @Column({ type: 'int', default: 0, comment: '力量' })
    strength!: number;

    // 角色智力属性。
    @Column({ type: 'int', default: 0, comment: '智力' })
    intelligence!: number;

    // 角色敏捷属性。
    @Column({ type: 'int', default: 0, comment: '敏捷' })
    agility!: number;

    // 角色幸运属性。
    @Column({ type: 'int', default: 0, comment: '幸运' })
    luck!: number;

    // 角色当前生命值。
    @Column({ type: 'int', default: 500, comment: '当前生命值' })
    hp!: number;

    // 角色当前法力值。
    @Column({ type: 'int', default: 100, comment: '当前法力值' })
    mp!: number;

    // 角色最大生命值。
    @Column({ type: 'int', default: 500, comment: '最大生命值' })
    hpMax!: number;

    // 角色最大法力值。
    @Column({ type: 'int', default: 100, comment: '最大法力值' })
    mpMax!: number;

    // 角色属性创建时间。
    @CreateDateColumn({ name: 'created_at', type: 'timestamptz', comment: '创建时间' })
    createdAt!: Date;

    // 角色属性最近更新时间。
    @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz', comment: '最近更新时间' })
    updatedAt!: Date;

    // 软删除时间，非空表示角色属性已删除。
    @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true, comment: '软删除时间' })
    deletedAt!: Date | null;
}
