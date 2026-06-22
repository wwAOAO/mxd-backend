/*
 * @Author: SCH
 * @Date: 2024-01-18 15:04:44
 * @LastEditors: SCH
 * @LastEditTime: 2024-01-18 15:11:09
 * @FilePath: \doll-admin\app\src\shared\const\err-code.ts
 * @Description: 自定义错误码
 */
export enum SQL_ERR_STATUS {
    DEFAULT = 440,
    KEY_REPEAT = 441,
    VALUE_TOO_LANG = 442,
    ENTITY_NOT_FOUND = 443,
    CANNOT_CREATE_ENTITY = 444,
}

export enum MERCHANT_ERR_CODE {
    INTEGRAL_NOT_ENOUGH = 10000, //库存不足
}
