const NodeCache = require("node-cache");

// 设置缓存：默认过期时间 1 天 (86400 秒)，定期检查周期 1 小时 (3600 秒)
const memoryCache = new NodeCache({ stdTTL: 86400, checkperiod: 3600, useClones: false });

class CacheService {
    static generateKey(hometown, age, year) {
        // 使用组合哈希，便于排查与避免冲撞。后续可引入 crypto md5。
        return `${hometown}-${age}-${year}`;
    }

    static get(key) {
        return memoryCache.get(key);
    }

    static set(key, data) {
        // ttl 由 NodeCache 初始化参数控制，也可动态指定。
        memoryCache.set(key, data);
    }
}

module.exports = CacheService;
