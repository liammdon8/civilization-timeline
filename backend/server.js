require('dotenv').config();
const express = require('express');
const cors = require('cors');
const apiRoutes = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// API 路由
app.use('/api', apiRoutes);

// 全局异常处理
app.use((err, req, res, next) => {
    console.error('[Global Error]', err.stack);
    res.status(500).json({ error: "服务器内部异常，穿越通道中断" });
});

app.listen(PORT, () => {
    console.log(`Backend Server running on port ${PORT}`);
});
