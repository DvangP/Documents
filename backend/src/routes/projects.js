const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { query, run, get } = require('../database/db');
const { logger } = require('../utils/logger');

const router = express.Router();
const VALID_PRIORITIES = new Set(['high', 'medium', 'low']);
const VALID_STATUSES = new Set(['Planning', 'Active', 'Waiting', 'Completed']);
const VALID_CATEGORIES = new Set(['Personal', 'Work', 'Finance', 'Learning', 'Health']);

function normalizePriority(priority) {
  return VALID_PRIORITIES.has(priority) ? priority : 'medium';
}

function normalizeStatus(status) {
  return VALID_STATUSES.has(status) ? status : 'Planning';
}

function normalizeCategory(category) {
  return VALID_CATEGORIES.has(category) ? category : 'Personal';
}

function calculateProjectSignals(project) {
  const now = new Date();
  const dueDate = project.due_date ? new Date(project.due_date) : null;
  const updatedAt = project.updated_at ? new Date(project.updated_at) : null;
  const notCompleted = project.status !== 'Completed';
  const isOverdue = Boolean(dueDate && notCompleted && dueDate < now);
  const staleThreshold = 7 * 24 * 60 * 60 * 1000;
  const isStalled = Boolean(
    updatedAt && notCompleted && (now.getTime() - updatedAt.getTime()) > staleThreshold
  );

  return {
    ...project,
    is_overdue: isOverdue,
    is_stalled: isStalled,
    attention: isOverdue || isStalled,
  };
}

function sortProjectsForWorkspace(projects) {
  const statusOrder = { Active: 0, Planning: 1, Waiting: 2, Completed: 3 };
  const priorityOrder = { high: 0, medium: 1, low: 2 };

  return [...projects].sort((a, b) => {
    const aStatus = statusOrder[a.status] ?? 9;
    const bStatus = statusOrder[b.status] ?? 9;
    if (aStatus !== bStatus) {
      return aStatus - bStatus;
    }

    const aPriority = priorityOrder[a.priority] ?? 9;
    const bPriority = priorityOrder[b.priority] ?? 9;
    if (aPriority !== bPriority) {
      return aPriority - bPriority;
    }

    if (a.due_date && b.due_date) {
      return new Date(a.due_date) - new Date(b.due_date);
    }
    if (a.due_date) return -1;
    if (b.due_date) return 1;

    return new Date(b.updated_at) - new Date(a.updated_at);
  });
}

router.get('/summary/weekly', async (req, res) => {
  try {
    const start = new Date();
    start.setDate(start.getDate() - 7);
    const startIso = start.toISOString();
    const projects = await query(
      'SELECT id, status, progress, updated_at FROM projects WHERE user_id = ?',
      [req.user.userId]
    );
    const touchedThisWeek = projects.filter((project) => project.updated_at >= startIso).length;
    const completedThisWeek = projects.filter(
      (project) => project.status === 'Completed' && project.updated_at >= startIso
    ).length;
    const activeCount = projects.filter((project) => project.status === 'Active').length;
    const avgProgress = projects.length
      ? Math.round(projects.reduce((sum, project) => sum + (project.progress || 0), 0) / projects.length)
      : 0;
    const day = new Date().getUTCDay();

    res.json({
      isSunday: day === 0,
      touchedThisWeek,
      completedThisWeek,
      activeCount,
      avgProgress,
      message: day === 0 ? 'Weekly review is ready. Capture wins, blockers, and next priorities.' : null,
    });
  } catch (error) {
    logger.error('Weekly summary error:', error);
    res.status(500).json({ error: 'Failed to fetch weekly project summary' });
  }
});

router.get('/', async (req, res) => {
  try {
    const projects = await query(
      `SELECT id, name, priority, status, due_date, owner, progress, key_next_action, notes, category, completed_at, created_at, updated_at
       FROM projects
       WHERE user_id = ?`,
      [req.user.userId]
    );
    const withSignals = projects.map(calculateProjectSignals);
    res.json(sortProjectsForWorkspace(withSignals));
  } catch (error) {
    logger.error('Get projects error:', error);
    res.status(500).json({ error: 'Failed to fetch projects' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const project = await get(
      `SELECT id, name, priority, status, due_date, owner, progress, key_next_action, notes, category, completed_at, created_at, updated_at
       FROM projects
       WHERE id = ? AND user_id = ?`,
      [req.params.id, req.user.userId]
    );

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    return res.json(calculateProjectSignals(project));
  } catch (error) {
    logger.error('Get project error:', error);
    return res.status(500).json({ error: 'Failed to fetch project' });
  }
});

router.post('/', async (req, res) => {
  try {
    const {
      name,
      priority,
      status,
      due_date,
      owner,
      progress,
      key_next_action,
      notes,
      category,
    } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Project name is required' });
    }

    const normalizedStatus = normalizeStatus(status);
    const normalizedPriority = normalizePriority(priority);
    const normalizedCategory = normalizeCategory(category);
    const projectId = uuidv4();
    const now = new Date().toISOString();
    const boundedProgress = Number.isFinite(Number(progress))
      ? Math.max(0, Math.min(100, Math.round(Number(progress))))
      : 0;
    const completedAt = normalizedStatus === 'Completed' ? now : null;

    await run(
      `INSERT INTO projects (
        id, user_id, name, priority, status, due_date, owner, progress, key_next_action, notes, category, completed_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        projectId,
        req.user.userId,
        String(name).trim(),
        normalizedPriority,
        normalizedStatus,
        due_date || null,
        owner || req.user.username,
        boundedProgress,
        key_next_action || '',
        notes || '',
        normalizedCategory,
        completedAt,
        now,
        now,
      ]
    );

    const created = await get(
      `SELECT id, name, priority, status, due_date, owner, progress, key_next_action, notes, category, completed_at, created_at, updated_at
       FROM projects
       WHERE id = ?`,
      [projectId]
    );

    return res.status(201).json(calculateProjectSignals(created));
  } catch (error) {
    logger.error('Create project error:', error);
    return res.status(500).json({ error: 'Failed to create project' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const existing = await get(
      `SELECT id, name, priority, status, due_date, owner, progress, key_next_action, notes, category, completed_at
       FROM projects
       WHERE id = ? AND user_id = ?`,
      [req.params.id, req.user.userId]
    );

    if (!existing) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const nextStatus = req.body.status ? normalizeStatus(req.body.status) : existing.status;
    const now = new Date().toISOString();
    const wasCompleted = existing.status === 'Completed';
    const isCompleted = nextStatus === 'Completed';
    const completedAt = isCompleted
      ? (wasCompleted ? existing.completed_at : now)
      : null;
    const progressValue = req.body.progress !== undefined
      ? Math.max(0, Math.min(100, Math.round(Number(req.body.progress) || 0)))
      : existing.progress;

    await run(
      `UPDATE projects
       SET name = ?, priority = ?, status = ?, due_date = ?, owner = ?, progress = ?, key_next_action = ?, notes = ?, category = ?, completed_at = ?, updated_at = ?
       WHERE id = ?`,
      [
        req.body.name ? String(req.body.name).trim() : existing.name,
        req.body.priority ? normalizePriority(req.body.priority) : existing.priority,
        nextStatus,
        req.body.due_date !== undefined ? req.body.due_date : existing.due_date,
        req.body.owner !== undefined ? req.body.owner : existing.owner,
        progressValue,
        req.body.key_next_action !== undefined ? req.body.key_next_action : existing.key_next_action,
        req.body.notes !== undefined ? req.body.notes : existing.notes,
        req.body.category ? normalizeCategory(req.body.category) : existing.category,
        completedAt,
        now,
        req.params.id,
      ]
    );

    const updated = await get(
      `SELECT id, name, priority, status, due_date, owner, progress, key_next_action, notes, category, completed_at, created_at, updated_at
       FROM projects
       WHERE id = ?`,
      [req.params.id]
    );

    return res.json(calculateProjectSignals(updated));
  } catch (error) {
    logger.error('Update project error:', error);
    return res.status(500).json({ error: 'Failed to update project' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const existing = await get(
      'SELECT id FROM projects WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.userId]
    );
    if (!existing) {
      return res.status(404).json({ error: 'Project not found' });
    }

    await run('DELETE FROM projects WHERE id = ?', [req.params.id]);
    return res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    logger.error('Delete project error:', error);
    return res.status(500).json({ error: 'Failed to delete project' });
  }
});

module.exports = router;
