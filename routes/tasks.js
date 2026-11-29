const express = require('express');
const db = require('../db');

const router = express.Router();

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const STATUSES = ['todo', 'in-progress', 'done'];
const PRIORITIES = ['low', 'medium', 'high'];

function clean(body, existing = {}) {
  const input = { ...existing, ...body };
  const errors = [];

  const title = typeof input.title === 'string' ? input.title.trim() : '';
  if (!title) errors.push('Title is required');
  else if (title.length > 120) errors.push('Title must be 120 characters or fewer');

  const description = input.description == null ? '' : input.description;
  if (typeof description !== 'string') errors.push('Description must be text');
  else if (description.length > 1000) errors.push('Description must be 1000 characters or fewer');

  const status = input.status || 'todo';
  if (!STATUSES.includes(status)) errors.push(`Status must be one of: ${STATUSES.join(', ')}`);

  const priority = input.priority || 'medium';
  if (!PRIORITIES.includes(priority)) errors.push(`Priority must be one of: ${PRIORITIES.join(', ')}`);

  let due = input.due_date || null;
  if (due !== null && (typeof due !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(due) || Number.isNaN(Date.parse(due)))) {
    errors.push('Due date must look like YYYY-MM-DD');
  }

  return {
    errors,
    task: { title, description: typeof description === 'string' ? description.trim() : '', status, priority, due_date: due }
  };
}

function parseId(req, res, next) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid task id' });
  req.taskId = id;
  next();
}

router.get('/', wrap(async (req, res) => {
  res.json(await db.all());
}));

router.get('/:id', parseId, wrap(async (req, res) => {
  const task = await db.get(req.taskId);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  res.json(task);
}));

router.post('/', wrap(async (req, res) => {
  const { errors, task } = clean(req.body || {});
  if (errors.length) return res.status(400).json({ error: errors.join('. ') });
  res.status(201).json(await db.create(task));
}));

router.put('/:id', parseId, wrap(async (req, res) => {
  if (!(await db.get(req.taskId))) return res.status(404).json({ error: 'Task not found' });
  const { errors, task } = clean(req.body || {});
  if (errors.length) return res.status(400).json({ error: errors.join('. ') });
  res.json(await db.update(req.taskId, task));
}));

router.patch('/:id', parseId, wrap(async (req, res) => {
  const existing = await db.get(req.taskId);
  if (!existing) return res.status(404).json({ error: 'Task not found' });
  const { errors, task } = clean(req.body || {}, existing);
  if (errors.length) return res.status(400).json({ error: errors.join('. ') });
  res.json(await db.update(req.taskId, task));
}));

router.delete('/:id', parseId, wrap(async (req, res) => {
  if (!(await db.remove(req.taskId))) return res.status(404).json({ error: 'Task not found' });
  res.status(204).end();
}));

module.exports = router;