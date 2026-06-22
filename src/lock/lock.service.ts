import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';

import { REQUEST_FAST_ERR } from './const/lock.const';

@Injectable()
export class LockService {
    private readonly logger = new Logger(LockService.name);

    constructor(@InjectRedis() private readonly redis: Redis) {}

    //加锁 expire:毫秒
    async lock(keyNameList: string[], expire: number) {
        const luaScript = `
            local err_code = 0
            local del_list = {}
            for i,key in ipairs(KEYS) do
                if not redis.call('SET', "lock:"..key, key, 'NX', 'PX', ARGV[1])  then
                    err_code = 1
                    break
                else 
                    del_list[i] = "lock:"..key
                end
            end
            if (err_code == 1 and #del_list > 0) then
                redis.call('DEL', unpack(del_list))
            end
            return err_code
        `;
        const res = await this.redis.eval(luaScript, keyNameList.length, [...keyNameList, expire.toString()]);
        if (res) {
            throw new BadRequestException(REQUEST_FAST_ERR);
        }
    }

    //解锁
    async unlock(keyNameList: string[]) {
        keyNameList = keyNameList.map(val => {
            return `lock:${val}`;
        });
        await this.redis.del(keyNameList);
    }
}
