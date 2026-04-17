const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { query, run, get } = require('../database/db');
const { logger } = require('../utils/logger');

const router = express.Router();

// GET all notes for user
router.get('/', async (req, res) => {
  try {
    // Scope every query by req.user.userId to prevent cross-user reads.
    const notes = await query(
      'SELECT id, title, content, created_at, updated_at FROM notes WHERE user_id = ? ORDER BY updated_at DESC',
      [req.user.userId]
    );
    res.json(notes);
  } catch (error) {
    logger.error('Get notes error:', error);
    res.status(500).json({ error: 'Failed to fetch notes' });
  }
});

// GET single note
router.get('/:id', async (req, res) => {
  try {
    const note = await get(
      'SELECT * FROM notes WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.userId]
    );

    if (!note) {
      return res.status(404).json({ error: 'Note not found' });
    }

    res.json(note);
  } catch (error) {
    logger.error('Get note error:', error);
    res.status(500).json({ error: 'Failed to fetch note' });
  }
});

// CREATE note
router.post('/', async (req, res) => {
  try {
    const { title, content } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }

    const id = uuidv4();
    const now = new Date().toISOString();

    await run(
      'INSERT INTO notes (id, user_id, title, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
      [id, req.user.userId, title, content || '', now, now]
    );

    const note = await get('SELECT * FROM notes WHERE id = ?', [id]);

    logger.info(`Note created: ${id}`);
    res.status(201).json(note);
  } catch (error) {
    logger.error('Create note error:', error);
    res.status(500).json({ error: 'Failed to create note' });
  }
});

// UPDATE note
router.put('/:id', async (req, res) => {
  try {
    const { title, content } = req.body;

    const note = await get(
      'SELECT * FROM notes WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.userId]
    );

    if (!note) {
      return res.status(404).json({ error: 'Note not found' });
    }

    const now = new Date().toISOString();

    await run(
      // Preserve existing values when the client omits a field in a partial update.
      'UPDATE notes SET title = ?, content = ?, updated_at = ? WHERE id = ?',
      [title || note.title, content !== undefined ? content : note.content, now, req.params.id]
    );

    const updated = await get('SELECT * FROM notes WHERE id = ?', [req.params.id]);

    logger.info(`Note updated: ${req.params.id}`);
    res.json(updated);
  } catch (error) {
    logger.error('Update note error:', error);
    res.status(500).json({ error: 'Failed to update note' });
  }
});

// DELETE note
router.delete('/:id', async (req, res) => {
  try {
    const note = await get(
      'SELECT * FROM notes WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.userId]
    );

    if (!note) {
      return res.status(404).json({ error: 'Note not found' });
    }

    await run('DELETE FROM notes WHERE id = ?', [req.params.id]);

    logger.info(`Note deleted: ${req.params.id}`);
    res.json({ message: 'Note deleted successfully' });
  } catch (error) {
    logger.error('Delete note error:', error);
    res.status(500).json({ error: 'Failed to delete note' });
  }
});

module.exports = router;
