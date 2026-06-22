import {
    Column,
    CreateDateColumn,
    DeleteDateColumn,
    Entity,
    Index,
    OneToMany,
    OneToOne,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from 'typeorm';
import { JobEntity } from './job.entity';
import { RoleProgressionEntity } from './role-progression.entity';
import { RoleStatEntity } from './role-stat.entity';

@Entity('role')
export class RoleEntity {
    // 角色主键 ID。
    @PrimaryGeneratedColumn('uuid', { comment: '角色主键 ID' })
    id!: string;

    // 所属账号 ID，账号服务通过该 ID 识别角色归属。
    @Index()
    @Column({ name: 'account_id', type: 'uuid', comment: '所属账号 ID' })
    accountId!: string;

    // 角色昵称。
    @Column({ type: 'varchar', length: 12, comment: '角色昵称' })
    nickname!: string;

    // 角色等级。
    @Column({ type: 'int', default: 1, comment: '角色等级' })
    level!: number;

    // 角色当前经验值。
    @Column({ type: 'bigint', default: 0, comment: '角色经验值' })
    exp!: string;

    // 玩家角色已拥有的职业列表。
    @OneToMany(() => JobEntity, (job) => job.role)
    jobs!: JobEntity[];

    // 角色属性信息。
    @OneToOne(() => RoleStatEntity, (stat) => stat.role)
    stat!: RoleStatEntity | null;

    // 角色成长点数信息。
    @OneToOne(() => RoleProgressionEntity, (progression) => progression.role)
    progression!: RoleProgressionEntity | null;

    // 角色当前所在地图 ID。
    @Column({ name: 'map_id', type: 'int', default: 0, comment: '当前所在地图 ID' })
    mapId!: number;

    // 角色在当前地图上的 X 坐标。
    @Column({ type: 'int', default: 0, comment: '当前地图 X 坐标' })
    x!: number;

    // 角色在当前地图上的 Y 坐标。
    @Column({ type: 'int', default: 0, comment: '当前地图 Y 坐标' })
    y!: number;

    // 角色创建时间。
    @CreateDateColumn({ name: 'created_at', type: 'timestamptz', comment: '创建时间' })
    createdAt!: Date;

    // 角色最近更新时间。
    @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz', comment: '最近更新时间' })
    updatedAt!: Date;

    // 软删除时间，非空表示角色已删除。
    @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true, comment: '软删除时间' })
    deletedAt!: Date | null;
}
