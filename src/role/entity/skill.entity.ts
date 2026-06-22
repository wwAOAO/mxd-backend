import {
    Column,
    CreateDateColumn,
    DeleteDateColumn,
    Entity,
    Index,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from 'typeorm';
import { JobEntity } from './job.entity';

@Entity('skill')
@Index(['jobId', 'code'], { unique: true })
export class SkillEntity {
    // 玩家已学习技能主键 ID。
    @PrimaryGeneratedColumn('uuid', { comment: '玩家已学习技能主键 ID' })
    id!: string;

    // 所属玩家职业 ID，关联 job 表。
    @Index()
    @Column({ name: 'job_id', type: 'uuid', comment: '所属玩家职业 ID' })
    jobId!: string;

    // 技能所属的玩家职业实体。
    @ManyToOne(() => JobEntity, (job) => job.skills, {
        nullable: false,
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'job_id' })
    job!: JobEntity;

    // 技能编码，用于标识玩家学会的是哪个技能。
    @Column({ type: 'varchar', length: 64, comment: '技能编码' })
    code!: string;

    // 技能显示名称。
    @Column({ type: 'varchar', length: 64, comment: '技能名称' })
    name!: string;

    // 玩家该技能等级。
    @Column({ type: 'int', default: 1, comment: '技能等级' })
    level!: number;

    // 玩家学习该技能的时间。
    @CreateDateColumn({ name: 'created_at', type: 'timestamptz', comment: '学习技能时间' })
    createdAt!: Date;

    // 玩家技能数据最近更新时间。
    @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz', comment: '最近更新时间' })
    updatedAt!: Date;

    // 软删除时间，非空表示该玩家技能已遗忘或删除。
    @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true, comment: '软删除时间' })
    deletedAt!: Date | null;
}
