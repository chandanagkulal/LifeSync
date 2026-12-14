
const Task = require('../models/Task')
const { createImmediateReminder } = require('../services/reminderService')

// Create a new task
const createTask = async (req, res) => {
  try {
    const { title, category, dueDate, priority } = req.body

    if (!title || !title.trim() || !dueDate) {
      return res.status(400).json({
        message: 'Task title and due date are required',
      })
    }

    const task = await Task.create({
      user: req.user._id,
      title,
      category,
      dueDate,
      priority,
    })

    await createImmediateReminder({
      userId: req.user._id,
      sourceType: 'task',
      record: task,
    }).catch((error) => console.error('Immediate task reminder failed:', error.message))

    res.status(201).json({
      message: 'Task created successfully',
      task,
    })
  } catch (error) {
    res.status(400).json({
      message: error.message,
    })
  }
}

// Get tasks belonging to the logged-in user
const getTasks = async (req, res) => {
  try {
    const tasks = await Task.find({
      user: req.user._id,
    }).sort({ createdAt: -1 })

    res.status(200).json({
      count: tasks.length,
      tasks,
    })
  } catch (error) {
    res.status(500).json({
      message: error.message,
    })
  }
}

// Update a task
const updateTask = async (req, res) => {
  try {
    const allowedFields = [
      'title',
      'category',
      'dueDate',
      'priority',
      'status',
    ]

    const updates = {}

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field]
      }
    })

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: 'No valid fields provided for update',
      })
    }

    const task = await Task.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user._id,
      },
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    )

    if (!task) {
      return res.status(404).json({
        message: 'Task not found',
      })
    }

    res.status(200).json({
      message: 'Task updated successfully',
      task,
    })
  } catch (error) {
    res.status(400).json({
      message: error.message,
    })
  }
}

// Delete a task
const deleteTask = async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    })

    if (!task) {
      return res.status(404).json({
        message: 'Task not found',
      })
    }

    res.status(200).json({
      message: 'Task deleted successfully',
    })
  } catch (error) {
    res.status(400).json({
      message: error.message,
    })
  }
}

module.exports = {
  createTask,
  getTasks,
  updateTask,
  deleteTask,
}
