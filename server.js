require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const fetch = require('node-fetch');

const app = express();
const PORT = process.env.PORT || 3000;
const DAILY_LIMIT = parseInt(process.env.DAILY_LIMIT || '10', 10);

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// 简单的内存缓存
const cache = new Map();

// IP 限流中间件
const apiLimiter = rateLimit({
    windowMs: 24 * 60 * 60 * 1000, // 24小时
    max: DAILY_LIMIT, 
    message: { error: "今日穿越能量已耗尽，请明天再来" },
    standardHeaders: true,
    legacyHeaders: false,
});

// 获取剩余次数 API
app.get('/api/status', (req, res) => {
    // hacky way to get remaining limit
    const ip = req.ip;
    const hits = req.rateLimit ? req.rateLimit.current : 0;
    const remaining = Math.max(0, DAILY_LIMIT - hits);
    res.json({ remaining, limit: DAILY_LIMIT });
});

// 核心生成接口
app.post('/api/generate', apiLimiter, async (req, res) => {
    const { hometown, age, year } = req.body;

    if (!hometown || !age || !year) {
        return res.status(400).json({ error: "坐标信息不全" });
    }

    // 生成缓存Key
    const cacheKey = `${hometown}-${age}-${year}`;
    if (cache.has(cacheKey)) {
        console.log(`Cache hit for ${cacheKey}`);
        return res.json(cache.get(cacheKey));
    }

    // 调用 LLM
    try {
        const result = await generateIdentity(hometown, age, year);
        
        // 存入缓存
        cache.set(cacheKey, result);
        // 为了防止内存泄漏，设置简单的过期或者限制大小
        if (cache.size > 1000) {
            const firstKey = cache.keys().next().value;
            cache.delete(firstKey);
        }

        res.json(result);
    } catch (error) {
        console.error("LLM Error:", error);
        res.status(500).json({ error: "时空裂缝干扰，生成失败" });
    }
});

// 调用 LLM 核心逻辑
async function generateIdentity(hometown, age, year) {
    const apiKey = process.env.LLM_API_KEY;
    const apiUrl = process.env.LLM_API_URL;

    // 如果没有配置真正的API Key，返回 Mock 数据（防止开发阶段报错）
    if (!apiKey || apiKey === 'sk-placeholder-key') {
        console.log("Using Mock Data (No valid API Key provided)");
        // 模拟网络延迟
        await new Promise(r => setTimeout(r, 1000));
        return {
            eastIdentity: `(模拟数据) ${age}岁的${hometown}人，在此时的中华大地你是一个吃着烤羊腿的野生游侠。`,
            westIdentity: `(模拟数据) 在平行时空的西方，你是一个刚给领主交完税的贫苦农奴。`
        };
    }

    // 实际调用大模型
    const systemPrompt = `你是一个脑洞大开的历史学家，专门为穿越者分配身份。风格：幽默、无厘头、带一点黑色幽默和历史真实感。
规则：
1. 根据用户提供的【家乡】、【年龄】和【目标年份】，分别生成【中华文明】和【西方文明】平行宇宙下的身份和当前状态。
2. 古代人均寿命短，年龄梗要玩起来（比如31岁可能已经是部落长老，50岁可能已入土）。
3. 地理梗要玩起来（比如偏远地区就是流放地、野人等）。
4. 输出必须是 JSON 格式，包含东、西方身份描述，每条描述不超过40个字。
格式要求：
{"eastIdentity": "描述", "westIdentity": "描述"}`;

    const userPrompt = `家乡：${hometown}\n年龄：${age}\n目标年份：公元 ${year} 年`;

    const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: "deepseek-chat", // 可替换为实际模型名
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: userPrompt }
            ],
            response_format: { type: "json_object" },
            max_tokens: 150, // 严格限制 token
            temperature: 0.8
        })
    });

    if (!response.ok) {
        throw new Error(`API Request Failed: ${response.status}`);
    }

    const data = await response.json();
    let content = data.choices[0].message.content;
    
    // 清理可能的 markdown 格式
    if (content.startsWith('```json')) {
        content = content.replace(/```json\n|\n```/g, '');
    }
    
    return JSON.parse(content);
}

app.listen(PORT, () => {
    console.log(`时空漫游指南后端已启动在 http://localhost:${PORT}`);
    console.log(`当前每日限制：${DAILY_LIMIT} 次/IP`);
});