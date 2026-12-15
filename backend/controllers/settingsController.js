
const bcrypt = require('bcryptjs')
const User = require('../models/User')

const getSettings = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select(
      '-password'
    )

    if (!user) {
      return res.status(404).json({
        message: 'User not found',
      })
    }

    res.status(200).json({
      profile: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
      preferences: user.preferences,
    })
  } catch (error) {
    res.status(500).json({
      message: 'Unable to load settings',
    })
  }
}

// Update name and email
const updateProfile = async (req, res) => {
  try {
    const { name, email } = req.body

    if (!name || !email) {
      return res.status(400).json({
        message: 'Name and email are required',
      })
    }

    const cleanName = name.trim()
    const cleanEmail = email.trim().toLowerCase()

    if (cleanName.length < 2 || cleanName.length > 50) {
      return res.status(400).json({
        message: 'Name must contain between 2 and 50 characters',
      })
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!emailPattern.test(cleanEmail)) {
      return res.status(400).json({
        message: 'Please enter a valid email address',
      })
    }

    const existingUser = await User.findOne({
      email: cleanEmail,
      _id: { $ne: req.user._id },
    })

    if (existingUser) {
      return res.status(409).json({
        message: 'This email address is already registered',
      })
    }

    const user = await User.findById(req.user._id)

    if (!user) {
      return res.status(404).json({
        message: 'User not found',
      })
    }

    user.name = cleanName
    user.email = cleanEmail

    await user.save()

    res.status(200).json({
      message: 'Profile updated successfully',
      profile: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    })
  } catch (error) {
    res.status(400).json({
      message: error.message || 'Unable to update profile',
    })
  }
}

// Change password
const changePassword = async (req, res) => {
  try {
    const {
      currentPassword,
      newPassword,
      confirmPassword,
    } = req.body

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        message: 'Please fill in all password fields',
      })
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        message: 'New password must contain at least 8 characters',
      })
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        message: 'New passwords do not match',
      })
    }

    const user = await User.findById(req.user._id)

    if (!user) {
      return res.status(404).json({
        message: 'User not found',
      })
    }

    const passwordMatches = await bcrypt.compare(
      currentPassword,
      user.password
    )

    if (!passwordMatches) {
      return res.status(400).json({
        message: 'Current password is incorrect',
      })
    }

    const sameAsCurrent = await bcrypt.compare(
      newPassword,
      user.password
    )

    if (sameAsCurrent) {
      return res.status(400).json({
        message: 'Choose a different password',
      })
    }

    user.password = await bcrypt.hash(newPassword, 10)
    await user.save()

    res.status(200).json({
      message: 'Password changed successfully. Please log in again.',
    })
  } catch (error) {
    res.status(500).json({
      message: 'Unable to change password',
    })
  }
}

// Update preferences
const updatePreferences = async (req, res) => {
  try {
    const {
      theme,
      currency,
      weekStartsOn,
      emailNotifications,
      reminders,
    } = req.body

    const user = await User.findById(req.user._id)

    if (!user) {
      return res.status(404).json({
        message: 'User not found',
      })
    }

    const allowedValues = {
      theme: ['Light', 'Dark', 'System'],
      accentColor: ['Terracotta', 'Blue', 'Green', 'Purple', 'Orange'],
      layout: ['Comfortable', 'Compact'],
      sidebarMode: ['Expanded', 'Compact'],
      fontSize: ['Small', 'Medium', 'Large'],
      currency: ['INR', 'USD', 'EUR', 'GBP'],
      weekStartsOn: ['Sunday', 'Monday'],
    }

    for (const field of [
      'theme', 'accentColor', 'layout', 'sidebarMode', 'fontSize',
      'currency', 'weekStartsOn',
    ]) {
      if (
        req.body[field] !== undefined &&
        !allowedValues[field].includes(req.body[field])
      ) {
        return res.status(400).json({
          message: `Invalid ${field} value`,
        })
      }
    }

    if (
      emailNotifications !== undefined &&
      typeof emailNotifications !== 'boolean'
    ) {
      return res.status(400).json({
        message: 'Invalid email notification value',
      })
    }

    if (
      reminders !== undefined &&
      typeof reminders !== 'boolean'
    ) {
      return res.status(400).json({
        message: 'Invalid reminder value',
      })
    }

    if (!user.preferences) {
      user.preferences = {}
    }

    if (theme !== undefined) user.preferences.theme = theme
    for (const field of ['accentColor', 'layout', 'sidebarMode', 'fontSize']) {
      if (req.body[field] !== undefined) user.preferences[field] = req.body[field]
    }
    if (currency !== undefined) user.preferences.currency = currency
    if (weekStartsOn !== undefined) {
      user.preferences.weekStartsOn = weekStartsOn
    }
    if (emailNotifications !== undefined) {
      user.preferences.emailNotifications = emailNotifications
    }
    if (reminders !== undefined) {
      user.preferences.reminders = reminders
    }

    await user.save()

    res.status(200).json({
      message: 'Preferences saved successfully',
      preferences: user.preferences,
    })
  } catch (error) {
    res.status(400).json({
      message: error.message || 'Unable to save preferences',
    })
  }
}

const resetAppearancePreferences = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
    if (!user) return res.status(404).json({ message: 'User not found' })

    user.preferences.theme = 'Light'
    user.preferences.accentColor = 'Terracotta'
    user.preferences.layout = 'Comfortable'
    user.preferences.sidebarMode = 'Expanded'
    user.preferences.fontSize = 'Medium'
    await user.save()

    return res.status(200).json({
      message: 'Appearance reset to defaults.',
      preferences: user.preferences,
    })
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to reset appearance' })
  }
}

module.exports = {
  getSettings,
  updateProfile,
  changePassword,
  updatePreferences,
  resetAppearancePreferences,
}
