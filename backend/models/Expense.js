
const mongoose = require('mongoose')

const expenseSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    type: {
      type: String,
      enum: ['Income', 'Expense'],
      required: true,
    },

    title: {
      type: String,
      required: [true, 'Transaction title is required'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },

    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than zero'],
    },

    category: {
      type: String,
      enum: [
        'Salary',
        'Freelance',
        'Business',
        'Investment',
        'Gift',
        'Food',
        'Transport',
        'Shopping',
        'Bills',
        'Health',
        'Education',
        'Entertainment',
        'Other',
      ],
      required: true,
    },

    date: {
      type: Date,
      required: [true, 'Transaction date is required'],
    },

    paymentMethod: {
      type: String,
      enum: ['Cash', 'UPI', 'Card', 'Bank Transfer', 'Other'],
      default: 'Other',
    },

    notes: {
      type: String,
      trim: true,
      maxlength: [300, 'Notes cannot exceed 300 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
)

const Expense = mongoose.model('Expense', expenseSchema)

module.exports = Expense
