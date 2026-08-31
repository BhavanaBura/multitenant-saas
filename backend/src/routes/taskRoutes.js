const express = require('express');
const { getTasks, getTaskById, createTask, updateTask, deleteTask } = require('../controllers/taskController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

// Both roles can view tasks (scoped: employees only see their own, enforced in controller)
router.get('/', getTasks);
router.get('/:id', getTaskById);
// Both roles can create tasks (e.g. an employee logging their own task); admins have no extra restriction
router.post('/', createTask);
// Employees may update status of their own tasks; admins may edit anything (enforced in controller)
router.put('/:id', updateTask);
router.delete('/:id', authorize('admin'), deleteTask);

module.exports = router;
