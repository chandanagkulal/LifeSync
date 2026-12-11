
const mongoose = require('mongoose')

const goalSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    title: {
      type: String,
      required: [true, 'Goal title is required'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },

    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },

    category: {
      type: String,
      enum: [
        'Personal',
        'Career',
        'Education',
        'Health',
        'Finance',
        'Learning',
        'Other',
      ],
      default: 'Personal',
    },

    priority: {
      type: String,
      enum: ['High', 'Medium', 'Low'],
      default: 'Medium',
    },

    targetDate: {
      type: Date,
      required: [true, 'Target date is required'],
    },

    progress: {
      type: Number,
      min: [0, 'Progress cannot be below zero'],
      max: [100, 'Progress cannot exceed 100'],
      default: 0,
    },

    status: {
      type: String,
      enum: ['Not Started', 'In Progress', 'Completed'],
      default: 'Not Started',
    },
  },
  {
    timestamps: true,
  }
)

const Goal = mongoose.model('Goal', goalSchema)

module.exports = Goal
