const express = require('express');
const router = express.Router();
const GenerateController = require('../controllers/generate');
const { apiLimiter } = require('../middlewares/rateLimiter');

// Core generation endpoint shielded by rateLimiter
router.post('/generate', apiLimiter, GenerateController.generate);

// Status check (no block from limiter, but tracks remaining state contextually)
router.get('/status', GenerateController.getStatus);

module.exports = router;
