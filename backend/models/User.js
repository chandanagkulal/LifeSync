
const mongoose = require('mongoose')

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must contain at least 2 characters'],
      maxlength: [50, 'Name cannot exceed 50 characters'],
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Please enter a valid email address',
      ],
    },

    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must contain at least 8 characters'],
    },

    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },

    emailVerified: {
      type: Boolean,
      default: true,
    },
    emailVerificationToken: String,
    emailVerificationExpires: Date,

    preferences: {
      theme: {
        type: String,
        enum: ['Light', 'Dark', 'System'],
        default: 'Light',
      },
      accentColor: {
        type: String,
        enum: ['Terracotta', 'Blue', 'Green', 'Purple', 'Orange'],
        default: 'Terracotta',
      },
      layout: {
        type: String,
        enum: ['Comfortable', 'Compact'],
        default: 'Comfortable',
      },
      sidebarMode: {
        type: String,
        enum: ['Expanded', 'Compact'],
        default: 'Expanded',
      },
      fontSize: {
        type: String,
        enum: ['Small', 'Medium', 'Large'],
        default: 'Medium',
      },
      currency: {
        type: String,
        enum: ['INR', 'USD', 'EUR', 'GBP'],
        default: 'INR',
      },
      weekStartsOn: {
        type: String,
        enum: ['Sunday', 'Monday'],
        default: 'Monday',
      },
      emailNotifications: {
        type: Boolean,
        default: true,
      },
      reminders: {
        type: Boolean,
        default: true,
      },
    },
  },
  { timestamps: true }
)

module.exports = mongoose.model('User', userSchema)
