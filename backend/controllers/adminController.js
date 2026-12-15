const mongoose = require('mongoose')
const User = require('../models/User')
const Task = require('../models/Task')
const Expense = require('../models/Expense')
const Bill = require('../models/Bill')
const Subscription = require('../models/Subscription')
const Goal = require('../models/Goal')
const CalendarEvent = require('../models/CalendarEvent')
const Announcement = require('../models/Announcement')

const getDashboard = async (req, res) => {
  try {
    const [totalUsers, activeUsers, inactiveUsers, tasks, expenses, bills, subscriptions, goals, events, announcements] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: { $ne: false } }),
      User.countDocuments({ isActive: false }),
      Task.countDocuments(),
      Expense.countDocuments(),
      Bill.countDocuments(),
      Subscription.countDocuments(),
      Goal.countDocuments(),
      CalendarEvent.countDocuments(),
      Announcement.countDocuments(),
    ])

    return res.status(200).json({
      users: { total: totalUsers, active: activeUsers, inactive: inactiveUsers },
      platform: { tasks, expenses, bills, subscriptions, goals, events, announcements },
    })
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to load admin dashboard' })
  }
}

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const getUsers = async (req, res) => {
  try {
    const query = String(req.query.q || '').trim().slice(0, 100)
    const filter = query
      ? { $or: [
        { name: { $regex: escapeRegex(query), $options: 'i' } },
        { email: { $regex: escapeRegex(query), $options: 'i' } },
      ] }
      : {}
    const users = await User.find(filter)
      .select('name email role isActive emailVerified createdAt lastLoginAt')
      .sort({ createdAt: -1 })
      .limit(200)

    return res.status(200).json({ users })
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to load users' })
  }
}

const getUserDetails = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid user ID' })
    }
    const user = await User.findById(req.params.id)
      .select('name email role isActive emailVerified createdAt lastLoginAt preferences.theme preferences.accentColor preferences.layout preferences.sidebarMode preferences.fontSize')
    if (!user) return res.status(404).json({ message: 'User not found' })
    return res.status(200).json({ user })
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to load user details' })
  }
}

const updateUserStatus = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid user ID' })
    }
    if (typeof req.body.isActive !== 'boolean') {
      return res.status(400).json({ message: 'isActive must be true or false' })
    }
    if (String(req.user._id).toLowerCase() === req.params.id.toLowerCase() && !req.body.isActive) {
      return res.status(400).json({ message: 'You cannot deactivate your own admin account' })
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { isActive: req.body.isActive } },
      { new: true, runValidators: true }
    ).select('name email role isActive emailVerified createdAt lastLoginAt')
    if (!user) return res.status(404).json({ message: 'User not found' })
    return res.status(200).json({ message: 'Account status updated.', user })
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to update account status' })
  }
}

const validateAnnouncement = (input) => {
  const title = typeof input.title === 'string' ? input.title.trim() : ''
  const message = typeof input.message === 'string' ? input.message.trim() : ''
  if (title.length < 3 || title.length > 120) return { error: 'Title must contain 3 to 120 characters.' }
  if (message.length < 3 || message.length > 1200) return { error: 'Message must contain 3 to 1200 characters.' }
  const startsAt = input.startsAt ? new Date(input.startsAt) : new Date()
  const endsAt = input.endsAt ? new Date(input.endsAt) : null
  if (Number.isNaN(startsAt.getTime()) || (endsAt && Number.isNaN(endsAt.getTime()))) {
    return { error: 'Enter valid announcement dates.' }
  }
  if (endsAt && endsAt <= startsAt) return { error: 'End date must be after the start date.' }
  if (input.isPublished !== undefined && typeof input.isPublished !== 'boolean') {
    return { error: 'isPublished must be true or false.' }
  }
  return { value: { title, message, startsAt, endsAt, isPublished: input.isPublished ?? true } }
}

const getAnnouncements = async (req, res) => {
  try {
    const announcements = await Announcement.find()
      .sort({ createdAt: -1 })
      .limit(200)
      .lean()
    return res.status(200).json({ announcements })
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to load announcements' })
  }
}

const createAnnouncement = async (req, res) => {
  const validation = validateAnnouncement(req.body)
  if (validation.error) return res.status(400).json({ message: validation.error })
  try {
    const announcement = await Announcement.create({ ...validation.value, createdBy: req.user._id })
    return res.status(201).json({ message: 'Announcement created.', announcement })
  } catch (error) {
    return res.status(400).json({ message: error.message || 'Unable to create announcement' })
  }
}

const updateAnnouncement = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid announcement ID' })
  }
  const validation = validateAnnouncement(req.body)
  if (validation.error) return res.status(400).json({ message: validation.error })
  try {
    const announcement = await Announcement.findByIdAndUpdate(
      req.params.id,
      { $set: validation.value },
      { new: true, runValidators: true }
    )
    if (!announcement) return res.status(404).json({ message: 'Announcement not found' })
    return res.status(200).json({ message: 'Announcement updated.', announcement })
  } catch (error) {
    return res.status(400).json({ message: error.message || 'Unable to update announcement' })
  }
}

const deleteAnnouncement = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid announcement ID' })
    }
    const announcement = await Announcement.findByIdAndDelete(req.params.id)
    if (!announcement) return res.status(404).json({ message: 'Announcement not found' })
    return res.status(200).json({ message: 'Announcement deleted.' })
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to delete announcement' })
  }
}

const getPublishedAnnouncements = async (req, res) => {
  try {
    const now = new Date()
    const announcements = await Announcement.find({
      isPublished: true,
      startsAt: { $lte: now },
      $or: [{ endsAt: null }, { endsAt: { $gt: now } }],
    })
      .select('title message startsAt endsAt createdAt')
      .sort({ startsAt: -1 })
      .limit(10)
      .lean()
    return res.status(200).json({ announcements })
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to load announcements' })
  }
}

module.exports = {
  getDashboard,
  getUsers,
  getUserDetails,
  updateUserStatus,
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
  getPublishedAnnouncements,
}
