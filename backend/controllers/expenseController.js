
const mongoose = require('mongoose')
const Expense = require('../models/Expense')
const {
  INCOME_CATEGORIES,
  EXPENSE_CATEGORIES,
  calculateFinanceSummary,
} = require('../utils/finance')

const isValidTransactionCategory = (type, category) =>
  (type === 'Income' && INCOME_CATEGORIES.includes(category)) ||
  (type === 'Expense' && EXPENSE_CATEGORIES.includes(category))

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
      description,
    } = req.body

    if (!type || typeof title !== 'string' || !title.trim() || amount === undefined || !category || !date) {
      return res.status(400).json({
        message: 'Please provide all required transaction details',
      })
    }

    if (!['Income', 'Expense'].includes(type)) {
      return res.status(400).json({
        message: 'Invalid transaction type',
      })
    }

    if (!isValidTransactionCategory(type, category)) {
      return res.status(400).json({ message: `Choose a valid ${type.toLowerCase()} category.` })
    }

    if (title.trim().length > 100 || String(description ?? notes ?? '').length > 1000) {
      return res.status(400).json({ message: 'Title or description is too long.' })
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
      notes: description ?? notes ?? '',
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

    res.status(200).json({
      count: transactions.length,
      summary: calculateFinanceSummary(transactions),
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
    if (req.body.description !== undefined && req.body.notes === undefined) {
      updates.notes = req.body.description
    }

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

    if (updates.title !== undefined && (typeof updates.title !== 'string' || !updates.title.trim())) {
      return res.status(400).json({
        message: 'Title cannot be empty',
      })
    }

    if (updates.title !== undefined && updates.title.trim().length > 100) {
      return res.status(400).json({ message: 'Title cannot exceed 100 characters.' })
    }

    if (updates.notes !== undefined && String(updates.notes).length > 1000) {
      return res.status(400).json({ message: 'Description cannot exceed 1000 characters.' })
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

    const transaction = await Expense.findOne({ _id: id, user: req.user._id })

    if (!transaction) {
      return res.status(404).json({
        message: 'Transaction not found',
      })
    }

    const finalType = updates.type || transaction.type
    const finalCategory = updates.category || transaction.category
    if (!isValidTransactionCategory(finalType, finalCategory)) {
      return res.status(400).json({ message: `Choose a valid ${finalType.toLowerCase()} category.` })
    }

    Object.assign(transaction, updates)
    await transaction.save()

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
