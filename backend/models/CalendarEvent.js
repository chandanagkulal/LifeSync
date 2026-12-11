
const mongoose = require('mongoose')

const calendarEventSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    category: {
      type: String,
      enum: ['Personal', 'Work', 'Health', 'Meeting', 'Reminder', 'Other'],
      default: 'Personal',
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      default: null,
    },
    allDay: {
      type: Boolean,
      default: false,
    },
    color: {
      type: String,
      enum: ['terracotta', 'blue', 'green', 'purple', 'orange'],
      default: 'terracotta',
    },
  },
  { timestamps: true }
)

calendarEventSchema.pre('validate', function () {
  if (this.endDate && this.startDate && this.endDate < this.startDate) {
    this.invalidate('endDate', 'End date cannot be before start date')
  }
})

module.exports = mongoose.model('CalendarEvent', calendarEventSchema)
