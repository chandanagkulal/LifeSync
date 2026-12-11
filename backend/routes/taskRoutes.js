
const express = require('express')

const router = express.Router()

const {
  createTask,
  getTasks,
  updateTask,
  deleteTask,
} = require('../controllers/taskController')

const { protect } = require('../middleware/authMiddleware')

// All routes below require a valid login token
router.use(protect)

// GET all tasks
router.get('/', getTasks)

// POST a new task
router.post('/', createTask)

// PUT update a task
router.put('/:id', updateTask)

// DELETE a task
router.delete('/:id', deleteTask)

module.exports = router
