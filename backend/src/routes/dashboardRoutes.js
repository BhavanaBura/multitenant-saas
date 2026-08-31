const express = require('express');
const { getDashboardStats } = require('../controllers/dashboardController');
const { getAiInsights } = require('../controllers/aiInsightsController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/', getDashboardStats);
router.get('/ai-insights', authorize('admin'), getAiInsights);

module.exports = router;
