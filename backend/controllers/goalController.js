
const Goal = require('../models/Goal')

// @desc   Create a goal
// @route  POST /api/goals
const createGoal = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      priority,
      targetDate,
      progress,
      status,
    } = req.body

    if (!title || !targetDate) {
      return res.status(400).json({
        message: 'Goal title and target date are required',
      })
    }

    const goal = await Goal.create({
      user: req.user._id,
      title,
      description,
      category,
      priority,
      targetDate,
      progress,
      status,
    })

    res.status(201).json({
      message: 'Goal created successfully',
      goal,
    })
  } catch (error) {
    res.status(400).json({
      message: error.message,
    })
  }
}

// @desc   Get all goals
// @route  GET /api/goals
const getGoals = async (req, res) => {
  try {
    const goals = await Goal.find({
      user: req.user._id,
    }).sort({ targetDate: 1 })

    const completedGoals = goals.filter(
      (goal) => goal.status === 'Completed'
    )

    const inProgressGoals = goals.filter(
      (goal) => goal.status === 'In Progress'
    )

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const overdueGoals = goals.filter((goal) => {
      const targetDate = new Date(goal.targetDate)
      targetDate.setHours(0, 0, 0, 0)

      return (
        goal.status !== 'Completed' &&
        targetDate < today
      )
    })

    const averageProgress = goals.length
      ? goals.reduce((total, goal) => total + goal.progress, 0) /
        goals.length
      : 0

    res.status(200).json({
      count: goals.length,
      summary: {
        totalGoals: goals.length,
        completedGoals: completedGoals.length,
        inProgressGoals: inProgressGoals.length,
        overdueGoals: overdueGoals.length,
        averageProgress: Number(averageProgress.toFixed(1)),
      },
      goals,
    })
  } catch (error) {
    res.status(500).json({
      message: error.message,
    })
  }
}

// @desc   Update a goal
// @route  PUT /api/goals/:id
const updateGoal = async (req, res) => {
  try {
    const goal = await Goal.findOne({
      _id: req.params.id,
      user: req.user._id,
    })

    if (!goal) {
      return res.status(404).json({
        message: 'Goal not found',
      })
    }

    const allowedFields = [
      'title',
      'description',
      'category',
      'priority',
      'targetDate',
      'progress',
      'status',
    ]

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        goal[field] = req.body[field]
      }
    })

    // Keep completion status and progress consistent
    if (goal.status === 'Completed') {
      goal.progress = 100
    } else if (goal.progress === 100) {
      goal.status = 'Completed'
    } else if (goal.progress > 0 && goal.status === 'Not Started') {
      goal.status = 'In Progress'
    } else if (goal.progress === 0 && goal.status === 'Completed') {
      goal.status = 'Not Started'
    }

    const updatedGoal = await goal.save()

    res.status(200).json({
      message: 'Goal updated successfully',
      goal: updatedGoal,
    })
  } catch (error) {
    res.status(400).json({
      message: error.message,
    })
  }
}

// @desc   Delete a goal
// @route  DELETE /api/goals/:id
const deleteGoal = async (req, res) => {
  try {
    const goal = await Goal.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    })

    if (!goal) {
      return res.status(404).json({
        message: 'Goal not found',
      })
    }

    res.status(200).json({
      message: 'Goal deleted successfully',
    })
  } catch (error) {
    res.status(500).json({
      message: error.message,
    })
  }
}

module.exports = {
  createGoal,
  getGoals,
  updateGoal,
  deleteGoal,
}
