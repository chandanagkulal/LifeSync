const Notification = require('../models/Notification')

const getNotifications = async (req, res) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ user: req.user._id })
        .sort({ createdAt: -1 })
        .limit(100)
        .select(
          'sourceType title message dueDate targetPath readAt emailStatus createdAt'
        )
        .lean(),
      Notification.countDocuments({
        user: req.user._id,
        readAt: null,
      }),
    ])

    res.status(200).json({ notifications, unreadCount })
  } catch (error) {
    res.status(500).json({
      message: error.message || 'Unable to fetch notifications',
    })
  }
}

const getUnreadCount = async (req, res) => {
  try {
    const unreadCount = await Notification.countDocuments({
      user: req.user._id,
      readAt: null,
    })

    res.status(200).json({ unreadCount })
  } catch (error) {
    res.status(500).json({
      message: error.message || 'Unable to fetch unread notifications',
    })
  }
}

const markNotificationRead = async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $set: { readAt: new Date() } },
      { new: true }
    ).select(
      'sourceType title message dueDate targetPath readAt emailStatus createdAt'
    )

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' })
    }

    res.status(200).json({
      message: 'Notification marked as read',
      notification,
    })
  } catch (error) {
    res.status(400).json({
      message: error.message || 'Unable to update notification',
    })
  }
}

const markAllNotificationsRead = async (req, res) => {
  try {
    const result = await Notification.updateMany(
      { user: req.user._id, readAt: null },
      { $set: { readAt: new Date() } }
    )

    res.status(200).json({
      message: 'Notifications marked as read',
      updatedCount: result.modifiedCount,
    })
  } catch (error) {
    res.status(500).json({
      message: error.message || 'Unable to update notifications',
    })
  }
}

module.exports = {
  getNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
}
