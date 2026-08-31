const express = require('express');
const {
  getCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
} = require('../controllers/customerController');
const { protect, authorize } = require('../middleware/auth');
const checkPlanLimit = require('../middleware/checkPlanLimit');
const Customer = require('../models/Customer');

const router = express.Router();

router.use(protect);

router.get('/', getCustomers);
router.get('/:id', getCustomerById);
router.post('/', authorize('admin'), checkPlanLimit(Customer, 'maxCustomers', 'customers'), createCustomer);
router.put('/:id', authorize('admin'), updateCustomer);
router.delete('/:id', authorize('admin'), deleteCustomer);

module.exports = router;
