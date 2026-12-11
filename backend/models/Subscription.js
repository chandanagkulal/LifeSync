
const mongoose = require('mongoose')

const subscriptionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    name: {
      type: String,
      required: [true, 'Subscription name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },

    category: {
      type: String,
      enum: [
        'Entertainment',
        'Music',
        'Software',
        'Shopping',
        'Education',
        'Fitness',
        'Other',
      ],
      default: 'Other',
    },

    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than zero'],
    },

    billingCycle: {
      type: String,
      enum: ['Weekly', 'Monthly', 'Yearly'],
      required: true,
      default: 'Monthly',
    },

    nextBillingDate: {
      type: Date,
      required: [true, 'Next billing date is required'],
    },

    status: {
      type: String,
      enum: ['Active', 'Paused', 'Cancelled'],
      default: 'Active',
    },

    paymentMethod: {
      type: String,
      enum: ['UPI', 'Card', 'Bank Transfer', 'Cash', 'Other'],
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

const Subscription = mongoose.model(
  'Subscription',
  subscriptionSchema
)

module.exports = Subscription
