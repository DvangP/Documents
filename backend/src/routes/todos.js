const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { query, run, get } = require('../database/db');
const { logger } = require('../utils/logger');

const router = express.Router();

// GET all todos for user
router.get('/', async (req, res) => {
  try {
    // Show all incomplete todos plus completed items finished today.
    // Completed work older than the current day remains in the DB but is hidden from active views.
    const todos = await query(
      `SELECT *
       FROM todos
       WHERE user_id = ?
         AND (
           completed = 0
           OR completed_at IS NULL
           OR datetime(completed_at) >= datetime('now', 'localtime', 'start of day')
         )
       ORDER BY completed ASC, due_date ASC, created_at DESC`,
      [req.user.userId]
    );
    res.json(todos);
  } catch (error) {
    logger.error('Get todos error:', error);
    res.status(500).json({ error: 'Failed to fetch todos' });
  }
});

// GET single todo
router.get('/:id', async (req, res) => {
  try {
    const todo = await get(
      'SELECT * FROM todos WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.userId]
    );

    if (!todo) {
      return res.status(404).json({ error: 'Todo not found' });
    }

    res.json(todo);
  } catch (error) {
    logger.error('Get todo error:', error);
    res.status(500).json({ error: 'Failed to fetch todo' });
  }
});

// CREATE todo
router.post('/', async (req, res) => {
  try {
    const { title, description, priority, due_date } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }

    const id = uuidv4();
    const now = new Date().toISOString();

    await run(
      `INSERT INTO todos
       (id, user_id, title, description, completed, completed_at, priority, due_date, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, req.user.userId, title, description || '', 0, null, priority || 'medium', due_date || null, now, now]
    );

    const todo = await get('SELECT * FROM todos WHERE id = ?', [id]);

    logger.info(`Todo created: ${id}`);
    res.status(201).json(todo);
  } catch (error) {
    logger.error('Create todo error:', error);
    res.status(500).json({ error: 'Failed to create todo' });
  }
});

// UPDATE todo
router.put('/:id', async (req, res) => {
  try {
    const { title, description, completed, priority, due_date } = req.body;

    const todo = await get(
      'SELECT * FROM todos WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.userId]
    );

    if (!todo) {
      return res.status(404).json({ error: 'Todo not found' });
    }

    const now = new Date().toISOString();

    const nextCompleted = completed !== undefined ? (completed ? 1 : 0) : todo.completed;
    const nextCompletedAt = nextCompleted
      ? (todo.completed ? (todo.completed_at || now) : now)
      : null;

    await run(
      // Convert booleans to sqlite-friendly integers while preserving partial updates.
      `UPDATE todos
       SET title = ?, description = ?, completed = ?, completed_at = ?, priority = ?, due_date = ?, updated_at = ?
       WHERE id = ?`,
      [
        title || todo.title,
        description !== undefined ? description : todo.description,
        nextCompleted,
        nextCompletedAt,
        priority || todo.priority,
        due_date || todo.due_date,
        now,
        req.params.id
      ]
    );

    const updated = await get('SELECT * FROM todos WHERE id = ?', [req.params.id]);

    logger.info(`Todo updated: ${req.params.id}`);
    res.json(updated);
  } catch (error) {
    logger.error('Update todo error:', error);
    res.status(500).json({ error: 'Failed to update todo' });
  }
});

// DELETE todo
router.delete('/:id', async (req, res) => {
  try {
    const todo = await get(
      'SELECT * FROM todos WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.userId]
    );

    if (!todo) {
      return res.status(404).json({ error: 'Todo not found' });
    }

    await run('DELETE FROM todos WHERE id = ?', [req.params.id]);

    logger.info(`Todo deleted: ${req.params.id}`);
    res.json({ message: 'Todo deleted successfully' });
  } catch (error) {
    logger.error('Delete todo error:', error);
    res.status(500).json({ error: 'Failed to delete todo' });
  }
});

module.exports = router;
