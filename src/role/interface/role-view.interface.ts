export interface RoleView {
    id: string;
    accountId: string;
    nickname: string;
    level: number;
    exp: string;
    strength: number;
    intelligence: number;
    agility: number;
    luck: number;
    hp: number;
    mp: number;
    hpMax: number;
    mpMax: number;
    ap: number;
    sp: number;
    totalAp: number;
    totalSp: number;
    mapId: number;
    x: number;
    y: number;
    createdAt: Date;
    updatedAt: Date;
}
