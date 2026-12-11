
const mongoose = require('mongoose')

const billSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    title: {
      type: String,
      required: [true, 'Bill title is required'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },

    category: {
      type: String,
      enum: [
        'Electricity',
        'Water',
        'Internet',
        'Rent',
        'Mobile',
        'Insurance',
        'Loan',
        'Other',
      ],
      required: true,
    },

    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than zero'],
    },

    dueDate: {
      type: Date,
      required: [true, 'Due date is required'],
    },

    status: {
      type: String,
      enum: ['Pending', 'Paid'],
      default: 'Pending',
    },

    paymentDate: {
      type: Date,
      default: null,
    },

    recurrence: {
      type: String,
      enum: ['One-time', 'Monthly', 'Quarterly', 'Yearly'],
      default: 'One-time',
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

const Bill = mongoose.model('Bill', billSchema)

module.exports = Bill
