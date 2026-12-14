const mongoose = require('mongoose')

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    sourceType: {
      type: String,
      enum: ['task', 'bill', 'subscription', 'calendar'],
      required: true,
    },
    sourceId: {
      type: String,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    dueDate: {
      type: Date,
      required: true,
    },
    targetPath: {
      type: String,
      required: true,
    },
    reminderKey: {
      type: String,
      required: true,
    },
    readAt: {
      type: Date,
      default: null,
    },
    emailStatus: {
      type: String,
      enum: ['pending', 'sending', 'sent', 'failed', 'not-configured', 'disabled'],
      default: 'pending',
    },
    emailAttempts: {
      type: Number,
      default: 0,
    },
    emailLastAttemptAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
)

notificationSchema.index({ user: 1, reminderKey: 1 }, { unique: true })
notificationSchema.index({ user: 1, createdAt: -1 })

module.exports = mongoose.model('Notification', notificationSchema)
