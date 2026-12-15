const express = require('express')
const { protect } = require('../middleware/authMiddleware')
const { getPublishedAnnouncements } = require('../controllers/adminController')

const router = express.Router()
router.use(protect)
router.get('/', getPublishedAnnouncements)

module.exports = router
