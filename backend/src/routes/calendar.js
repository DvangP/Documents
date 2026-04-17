const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { query, run, get } = require('../database/db');
const { logger } = require('../utils/logger');

const router = express.Router();

// GET all calendar events for user
router.get('/', async (req, res) => {
  try {
    // The dashboard expects chronological results for the event list and month view.
    const events = await query(
      'SELECT * FROM calendar_events WHERE user_id = ? ORDER BY date ASC, time ASC',
      [req.user.userId]
    );
    res.json(events);
  } catch (error) {
    logger.error('Get calendar events error:', error);
    res.status(500).json({ error: 'Failed to fetch calendar events' });
  }
});

// GET events for specific date range
router.get('/range/:startDate/:endDate', async (req, res) => {
  try {
    const { startDate, endDate } = req.params;
    // Range queries keep the monthly calendar fetch small instead of loading the full table.
    const events = await query(
      'SELECT * FROM calendar_events WHERE user_id = ? AND date BETWEEN ? AND ? ORDER BY date ASC, time ASC',
      [req.user.userId, startDate, endDate]
    );
    res.json(events);
  } catch (error) {
    logger.error('Get calendar range error:', error);
    res.status(500).json({ error: 'Failed to fetch calendar events' });
  }
});

// GET single event
router.get('/:id', async (req, res) => {
  try {
    const event = await get(
      'SELECT * FROM calendar_events WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.userId]
    );

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    res.json(event);
  } catch (error) {
    logger.error('Get event error:', error);
    res.status(500).json({ error: 'Failed to fetch event' });
  }
});

// CREATE event
router.post('/', async (req, res) => {
  try {
    const { title, description, date, time, duration_minutes } = req.body;

    if (!title || !date) {
      return res.status(400).json({ error: 'Title and date are required' });
    }

    const id = uuidv4();
    const now = new Date().toISOString();

    await run(
      'INSERT INTO calendar_events (id, user_id, title, description, date, time, duration_minutes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, req.user.userId, title, description || '', date, time || null, duration_minutes || null, now, now]
    );

    const event = await get('SELECT * FROM calendar_events WHERE id = ?', [id]);

    logger.info(`Calendar event created: ${id}`);
    res.status(201).json(event);
  } catch (error) {
    logger.error('Create event error:', error);
    res.status(500).json({ error: 'Failed to create event' });
  }
});

// UPDATE event
router.put('/:id', async (req, res) => {
  try {
    const { title, description, date, time, duration_minutes } = req.body;

    const event = await get(
      'SELECT * FROM calendar_events WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.userId]
    );

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const now = new Date().toISOString();

    await run(
      // Preserve existing fields so the frontend can send partial event edits later if needed.
      'UPDATE calendar_events SET title = ?, description = ?, date = ?, time = ?, duration_minutes = ?, updated_at = ? WHERE id = ?',
      [
        title || event.title,
        description !== undefined ? description : event.description,
        date || event.date,
        time !== undefined ? time : event.time,
        duration_minutes !== undefined ? duration_minutes : event.duration_minutes,
        now,
        req.params.id
      ]
    );

    const updated = await get('SELECT * FROM calendar_events WHERE id = ?', [req.params.id]);

    logger.info(`Calendar event updated: ${req.params.id}`);
    res.json(updated);
  } catch (error) {
    logger.error('Update event error:', error);
    res.status(500).json({ error: 'Failed to update event' });
  }
});

// DELETE event
router.delete('/:id', async (req, res) => {
  try {
    const event = await get(
      'SELECT * FROM calendar_events WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.userId]
    );

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    await run('DELETE FROM calendar_events WHERE id = ?', [req.params.id]);

    logger.info(`Calendar event deleted: ${req.params.id}`);
    res.json({ message: 'Event deleted successfully' });
  } catch (error) {
    logger.error('Delete event error:', error);
    res.status(500).json({ error: 'Failed to delete event' });
  }
});

module.exports = router;
