import {
    Column,
    CreateDateColumn,
    DeleteDateColumn,
    Entity,
    Index,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from 'typeorm';
import { AccountStatus } from '../enum/account-status.enum';

@Entity({ name: 'account', comment: '账号表' })
export class AccountEntity {
    // 账号主键。
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    // 登录用户名，账号内唯一。
    @Index({ unique: true })
    @Column({ type: 'varchar', length: 64, comment: '登录用户名，账号内唯一' })
    username!: string;

    // 登录密码哈希值，不保存明文密码。
    @Column({ name: 'password_hash', type: 'varchar', length: 255, comment: '登录密码哈希值，不保存明文密码' })
    passwordHash!: string;

    // 玩家昵称，默认可使用用户名。
    @Column({ type: 'varchar', length: 64, nullable: true, comment: '玩家昵称，默认可使用用户名' })
    nickname!: string | null;

    // 绑定手机号，账号内唯一。
    @Index({ unique: true })
    @Column({ type: 'varchar', length: 32, nullable: true, comment: '绑定手机号，账号内唯一' })
    phone!: string | null;

    // 绑定邮箱，账号内唯一。
    @Index({ unique: true })
    @Column({ type: 'varchar', length: 128, nullable: true, comment: '绑定邮箱，账号内唯一' })
    email!: string | null;

    // 头像图片地址。
    @Column({ name: 'avatar_url', type: 'varchar', length: 512, nullable: true, comment: '头像图片地址' })
    avatarUrl!: string | null;

    // 账号状态，disabled 状态会禁止登录。
    @Column({
        type: 'enum',
        enum: AccountStatus,
        default: AccountStatus.ENABLED,
        comment: '账号状态，disabled 状态禁止登录和访问受保护接口',
    })
    status!: AccountStatus;

    // 实名认证姓名。
    @Column({ name: 'real_name', type: 'varchar', length: 64, nullable: true, comment: '实名认证姓名' })
    realName!: string | null;

    // 实名认证证件号。
    @Column({ name: 'id_card_no', type: 'varchar', length: 32, nullable: true, comment: '实名认证证件号' })
    idCardNo!: string | null;

    // 实名认证通过时间。
    @Column({ name: 'real_name_verified_at', type: 'timestamptz', nullable: true, comment: '实名认证通过时间' })
    realNameVerifiedAt!: Date | null;

    // 封号原因。
    @Column({ name: 'ban_reason', type: 'varchar', length: 255, nullable: true, comment: '封号原因' })
    banReason!: string | null;

    // 封号时间。
    @Column({ name: 'banned_at', type: 'timestamptz', nullable: true, comment: '封号时间' })
    bannedAt!: Date | null;

    // 最近上报的设备信息，如设备 ID、系统版本、机型等。
    @Column({ name: 'device_info', type: 'jsonb', nullable: true, comment: '最近上报的设备信息' })
    deviceInfo!: Record<string, unknown> | null;

    // 设备信息最近更新时间。
    @Column({ name: 'device_updated_at', type: 'timestamptz', nullable: true, comment: '设备信息最近更新时间' })
    deviceUpdatedAt!: Date | null;

    // 最近一次登录时间。
    @Column({ name: 'last_login_at', type: 'timestamptz', nullable: true, comment: '最近一次登录时间' })
    lastLoginAt!: Date | null;

    // 账号创建时间。
    @CreateDateColumn({ name: 'created_at', type: 'timestamptz', comment: '账号创建时间' })
    createdAt!: Date;

    // 账号资料最近更新时间。
    @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz', comment: '账号资料最近更新时间' })
    updatedAt!: Date;

    // 软删除时间，非空表示账号已被删除。
    @DeleteDateColumn({
        name: 'deleted_at',
        type: 'timestamptz',
        nullable: true,
        comment: '软删除时间，非空表示账号已删除',
    })
    deletedAt!: Date | null;
}
