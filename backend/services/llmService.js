const fetch = require('node-fetch');

class LlmService {
    static async generateIdentity(hometown, age, year) {
        const apiKey = process.env.LLM_API_KEY;
        const apiUrl = process.env.LLM_API_URL;

        if (!apiKey || apiKey === 'sk-placeholder-key') {
            return this.mockGenerate(hometown, age, year);
        }

        const systemPrompt = `你是一个脑洞大开的历史学家，专门为穿越者分配身份。风格：幽默、无厘头、带一点黑色幽默和历史真实感。
规则：
1. 根据用户提供的【家乡】、【年龄】和【目标年份】，分别生成【中华文明】和【西方文明】平行宇宙下的身份和当前状态。
2. 古代人均寿命短，年龄梗要玩起来（比如31岁可能已经是部落长老，50岁可能已入土）。
3. 地理梗要玩起来（比如偏远地区就是流放地、野人等）。
4. 输出必须是 JSON 格式，包含东、西方身份描述，每条描述不超过40个字。
格式要求：
{"eastIdentity": "描述", "westIdentity": "描述"}`;

        const userPrompt = `家乡：${hometown}\n年龄：${age}\n目标年份：公元 ${year} 年`;

        try {
            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify({
                    model: "deepseek-chat",
                    messages: [
                        { role: "system", content: systemPrompt },
                        { role: "user", content: userPrompt }
                    ],
                    response_format: { type: "json_object" },
                    max_tokens: 150,
                    temperature: 0.8
                })
            });

            if (!response.ok) {
                throw new Error(`API Request Failed: ${response.status} - ${await response.text()}`);
            }

            const data = await response.json();
            const content = data.choices[0].message.content;
            return this.parseJsonResponse(content);
        } catch (error) {
            console.error("LLM Error:", error);
            throw new Error("时空裂缝干扰，生成失败");
        }
    }

    static async mockGenerate(hometown, age, year) {
        console.log("Using Mock Data (No valid API Key provided)");
        await new Promise(r => setTimeout(r, 1000));
        return {
            eastIdentity: `(模拟) ${age}岁的${hometown}人，在此时的中华大地你是一个吃着烤羊腿的野生游侠。`,
            westIdentity: `(模拟) 在平行时空的西方，你是一个刚给领主交完税的贫苦农奴。`
        };
    }

    static parseJsonResponse(content) {
        // Fallback robust json extraction to handle markdown wrappers
        let cleanContent = content;
        try {
            const match = content.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
            if (match) cleanContent = match[1];
            return JSON.parse(cleanContent);
        } catch (e) {
            console.error("JSON Parse error:", e, "Raw output:", content);
            throw new Error("模型解析异常，请重试");
        }
    }
}

module.exports = LlmService;
