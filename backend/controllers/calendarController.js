
const CalendarEvent = require('../models/CalendarEvent')
const { createImmediateReminder } = require('../services/reminderService')

// Create event
const createEvent = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      startDate,
      endDate,
      allDay,
      color,
    } = req.body

    if (!title || !startDate) {
      return res.status(400).json({
        message: 'Event title and start date are required',
      })
    }

    const event = await CalendarEvent.create({
      user: req.user._id,
      title,
      description,
      category,
      startDate,
      endDate: endDate || null,
      allDay,
      color,
    })

    await createImmediateReminder({
      userId: req.user._id,
      sourceType: 'calendar',
      record: event,
    }).catch((error) => console.error('Immediate calendar reminder failed:', error.message))

    res.status(201).json({
      message: 'Event created successfully',
      event,
    })
  } catch (error) {
    res.status(400).json({
      message: error.message || 'Unable to create event',
    })
  }
}

// Get logged-in user's events
const getEvents = async (req, res) => {
  try {
    const events = await CalendarEvent.find({
      user: req.user._id,
    }).sort({ startDate: 1 })

    res.status(200).json({
      count: events.length,
      events,
    })
  } catch (error) {
    res.status(500).json({
      message: 'Unable to fetch calendar events',
    })
  }
}

// Update event
const updateEvent = async (req, res) => {
  try {
    const event = await CalendarEvent.findOne({
      _id: req.params.id,
      user: req.user._id,
    })

    if (!event) {
      return res.status(404).json({
        message: 'Event not found',
      })
    }

    const allowedFields = [
      'title',
      'description',
      'category',
      'startDate',
      'endDate',
      'allDay',
      'color',
    ]

    allowedFields.forEach((field) => {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        event[field] = req.body[field]
      }
    })

    await event.save()

    res.status(200).json({
      message: 'Event updated successfully',
      event,
    })
  } catch (error) {
    res.status(400).json({
      message: error.message || 'Unable to update event',
    })
  }
}

// Delete event
const deleteEvent = async (req, res) => {
  try {
    const event = await CalendarEvent.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    })

    if (!event) {
      return res.status(404).json({
        message: 'Event not found',
      })
    }

    res.status(200).json({
      message: 'Event deleted successfully',
    })
  } catch (error) {
    res.status(500).json({
      message: 'Unable to delete event',
    })
  }
}

module.exports = {
  createEvent,
  getEvents,
  updateEvent,
  deleteEvent,
}
