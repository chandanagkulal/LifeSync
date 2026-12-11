
const mongoose = require('mongoose')
const Expense = require('../models/Expense')

// Create transaction
const createExpense = async (req, res) => {
  try {
    const {
      type,
      title,
      amount,
      category,
      date,
      paymentMethod,
      notes,
    } = req.body

    if (!type || !title || amount === undefined || !category || !date) {
      return res.status(400).json({
        message: 'Please provide all required transaction details',
      })
    }

    if (!['Income', 'Expense'].includes(type)) {
      return res.status(400).json({
        message: 'Invalid transaction type',
      })
    }

    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      return res.status(400).json({
        message: 'Amount must be greater than zero',
      })
    }

    if (isNaN(Date.parse(date))) {
      return res.status(400).json({
        message: 'Please provide a valid date',
      })
    }

    const transaction = await Expense.create({
      user: req.user._id,
      type,
      title,
      amount: Number(amount),
      category,
      date,
      paymentMethod,
      notes,
    })

    res.status(201).json({
      message: 'Transaction created successfully',
      transaction,
    })
  } catch (error) {
    res.status(400).json({
      message: error.message,
    })
  }
}

// Get all transactions and summary
const getExpenses = async (req, res) => {
  try {
    const transactions = await Expense.find({
      user: req.user._id,
    }).sort({ date: -1, createdAt: -1 })

    const totalIncome = transactions
      .filter((item) => item.type === 'Income')
      .reduce((total, item) => total + item.amount, 0)

    const totalExpenses = transactions
      .filter((item) => item.type === 'Expense')
      .reduce((total, item) => total + item.amount, 0)

    res.status(200).json({
      count: transactions.length,
      summary: {
        totalIncome,
        totalExpenses,
        balance: totalIncome - totalExpenses,
      },
      transactions,
    })
  } catch (error) {
    res.status(500).json({
      message: error.message,
    })
  }
}

// Update transaction
const updateExpense = async (req, res) => {
  try {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: 'Invalid transaction ID',
      })
    }

    const allowedFields = [
      'type',
      'title',
      'amount',
      'category',
      'date',
      'paymentMethod',
      'notes',
    ]

    const updates = {}

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field]
      }
    })

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: 'No valid update fields provided',
      })
    }

    if (
      updates.type !== undefined &&
      !['Income', 'Expense'].includes(updates.type)
    ) {
      return res.status(400).json({
        message: 'Invalid transaction type',
      })
    }

    if (updates.title !== undefined && !updates.title.trim()) {
      return res.status(400).json({
        message: 'Title cannot be empty',
      })
    }

    if (updates.amount !== undefined) {
      if (
        !Number.isFinite(Number(updates.amount)) ||
        Number(updates.amount) <= 0
      ) {
        return res.status(400).json({
          message: 'Amount must be greater than zero',
        })
      }

      updates.amount = Number(updates.amount)
    }

    if (
      updates.date !== undefined &&
      isNaN(Date.parse(updates.date))
    ) {
      return res.status(400).json({
        message: 'Invalid transaction date',
      })
    }

    const transaction = await Expense.findOneAndUpdate(
      {
        _id: id,
        user: req.user._id,
      },
      updates,
      {
        new: true,
        runValidators: true,
      }
    )

    if (!transaction) {
      return res.status(404).json({
        message: 'Transaction not found',
      })
    }

    res.status(200).json({
      message: 'Transaction updated successfully',
      transaction,
    })
  } catch (error) {
    res.status(400).json({
      message: error.message,
    })
  }
}

// Delete transaction
const deleteExpense = async (req, res) => {
  try {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: 'Invalid transaction ID',
      })
    }

    const transaction = await Expense.findOneAndDelete({
      _id: id,
      user: req.user._id,
    })

    if (!transaction) {
      return res.status(404).json({
        message: 'Transaction not found',
      })
    }

    res.status(200).json({
      message: 'Transaction deleted successfully',
    })
  } catch (error) {
    res.status(500).json({
      message: error.message,
    })
  }
}

module.exports = {
  createExpense,
  getExpenses,
  updateExpense,
  deleteExpense,
}
