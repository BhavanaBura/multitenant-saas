const express = require('express');
const { getSubscription, updateSubscription } = require('../controllers/subscriptionController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/', getSubscription);
router.put('/', authorize('admin'), updateSubscription);

module.exports = router;
