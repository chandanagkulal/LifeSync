
const express = require('express')
const router = express.Router()

const {
  createEvent,
  getEvents,
  updateEvent,
  deleteEvent,
} = require('../controllers/calendarController')

const { protect } = require('../middleware/authMiddleware')

router.use(protect)

router.route('/')
  .get(getEvents)
  .post(createEvent)

router.route('/:id')
  .put(updateEvent)
  .delete(deleteEvent)

module.exports = router
