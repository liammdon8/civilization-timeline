const rateLimit = require('express-rate-limit');
const DAILY_LIMIT = parseInt(process.env.DAILY_LIMIT || '10', 10);

const apiLimiter = rateLimit({
    windowMs: 24 * 60 * 60 * 1000, // 24小时
    max: DAILY_LIMIT, 
    message: { error: "今日穿越能量已耗尽，请明天再来" },
    standardHeaders: true,
    legacyHeaders: false,
});

module.exports = {
    apiLimiter,
    DAILY_LIMIT
};
