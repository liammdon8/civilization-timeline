const LlmService = require('../services/llmService');
const CacheService = require('../services/cacheService');

class GenerateController {
    static async generate(req, res, next) {
        try {
            const { hometown, age, year } = req.body;

            // Param validation
            if (!hometown || !age || !year) {
                return res.status(400).json({ error: "坐标信息不全" });
            }

            const cacheKey = CacheService.generateKey(hometown, age, year);
            const cachedData = CacheService.get(cacheKey);

            if (cachedData) {
                console.log(`Cache hit for ${cacheKey}`);
                return res.json(cachedData);
            }

            // Call logic
            const result = await LlmService.generateIdentity(hometown, age, year);

            // Set TTL cache
            CacheService.set(cacheKey, result);

            res.json(result);
        } catch (error) {
            next(error);
        }
    }

    static getStatus(req, res) {
        const { DAILY_LIMIT } = require('../middlewares/rateLimiter');
        const hits = req.rateLimit ? req.rateLimit.current : 0;
        const remaining = Math.max(0, DAILY_LIMIT - hits);
        res.json({ remaining, limit: DAILY_LIMIT });
    }
}

module.exports = GenerateController;
