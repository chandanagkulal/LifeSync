const express = require('express')
const { protect, requireAdmin } = require('../middleware/authMiddleware')
const {
  getDashboard,
  getUsers,
  getUserDetails,
  updateUserStatus,
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} = require('../controllers/adminController')

const router = express.Router()
router.use(protect, requireAdmin)

router.get('/dashboard', getDashboard)
router.get('/users', getUsers)
router.get('/users/:id', getUserDetails)
router.patch('/users/:id/status', updateUserStatus)
router.get('/announcements', getAnnouncements)
router.post('/announcements', createAnnouncement)
router.put('/announcements/:id', updateAnnouncement)
router.delete('/announcements/:id', deleteAnnouncement)

module.exports = router
