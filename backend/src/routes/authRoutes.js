const express = require('express');
const { registerOrganization, login, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/register-organization', registerOrganization);
router.post('/login', login);
router.get('/me', protect, getMe);

module.exports = router;
