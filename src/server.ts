import express from 'express';
import cors from 'cors';
import { initializeDb, db, all, get, run } from './shared/db';
import { notifyManager } from './shared/notifications';
import { EscalationEngine, TaskRecord } from './services/escalation-engine';

const app = express();
const port = process.env.PORT ? Number(process.env.PORT) : 4000;

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/tasks', async (_req, res) => {
  try {
    const tasks = await all<TaskRecord>('SELECT * FROM tasks ORDER BY due_date ASC', []);
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

app.post('/tasks', async (req, res) => {
  try {
    const { title, due_date, assignee_id, manager_id } = req.body;

    if (!title || !due_date) {
      return res.status(400).json({ error: 'title and due_date are required' });
    }

    await run(
      'INSERT INTO tasks (title, status, due_date, assignee_id, manager_id) VALUES (?, ?, ?, ?, ?)',
      [title, 'pending', due_date, assignee_id ?? null, manager_id ?? null]
    );

    const created = await get<{ id: number }>('SELECT last_insert_rowid() AS id', []);

    res.status(201).json({
      id: created.id,
      title,
      status: 'pending',
      due_date,
      assignee_id: assignee_id ?? null,
      manager_id: manager_id ?? null,
    });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

app.get('/escalations', async (_req, res) => {
  try {
    const escalations = await all<any>('SELECT * FROM escalations ORDER BY escalated_at DESC', []);
    res.json(escalations);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

app.post('/escalations', async (req, res) => {
  try {
    const { task_id } = req.body;

    if (!task_id) {
      return res.status(400).json({ error: 'task_id is required' });
    }

    const task = await get<TaskRecord>('SELECT * FROM tasks WHERE id = ?', [task_id]);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const existing = await get<any>('SELECT * FROM escalations WHERE task_id = ?', [task_id]);
    if (existing) {
      return res.status(400).json({ error: 'Task already escalated' });
    }

    const now = new Date().toISOString();
    await run('INSERT INTO escalations (task_id, escalated_at, status) VALUES (?, ?, ?)', [task_id, now, 'pending']);
    await run('INSERT INTO audit_logs (action, timestamp, metadata) VALUES (?, ?, ?)', [
      'escalation_created',
      now,
      JSON.stringify({ task_id, manager_id: task.manager_id }),
    ]);

    await notifyManager({
      managerId: task.manager_id,
      taskId: task.id,
      title: task.title,
      assigneeId: task.assignee_id,
      dueDate: task.due_date,
    });

    const created = await get<{ id: number }>('SELECT last_insert_rowid() AS id', []);
    res.status(201).json({ id: created.id, task_id, escalated_at: now, status: 'pending' });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

app.patch('/escalations/:id', async (req, res) => {
  try {
    const escalationId = Number(req.params.id);
    const { status } = req.body;
    const validStatuses = new Set(['pending', 'resolved', 'ignored']);

    if (!status || !validStatuses.has(status)) {
      return res.status(400).json({ error: 'status is required and must be pending, resolved, or ignored' });
    }

    const escalation = await get<any>('SELECT * FROM escalations WHERE id = ?', [escalationId]);
    if (!escalation) {
      return res.status(404).json({ error: 'Escalation not found' });
    }

    await run('UPDATE escalations SET status = ? WHERE id = ?', [status, escalationId]);
    await run('INSERT INTO audit_logs (action, timestamp, metadata) VALUES (?, ?, ?)', [
      'escalation_status_updated',
      new Date().toISOString(),
      JSON.stringify({ escalation_id: escalationId, status }),
    ]);

    res.json({ id: escalationId, task_id: escalation.task_id, status });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

app.post('/notifications/trigger', async (_req, res) => {
  try {
    const pendingEscalations = await all<any>(
      `SELECT e.id AS escalation_id, e.task_id, t.title, t.assignee_id, t.manager_id, t.due_date
       FROM escalations e
       JOIN tasks t ON t.id = e.task_id
       WHERE e.status = ?`,
      ['pending']
    );

    for (const escalation of pendingEscalations) {
      await notifyManager({
        managerId: escalation.manager_id,
        taskId: escalation.task_id,
        title: escalation.title,
        assigneeId: escalation.assignee_id,
        dueDate: escalation.due_date,
      });
    }

    res.status(202).json({ triggered: pendingEscalations.length });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

app.post('/check-escalations', async (_req, res) => {
  try {
    const engine = new EscalationEngine(db);
    const created = await engine.detectAndCreateEscalations();
    res.json({ created });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

initializeDb()
  .then(() => {
    app.listen(port, () => {
      console.log(`Backend running on http://localhost:${port}`);
    });
  })
  .catch(error => {
    console.error('Failed to initialize database:', error);
    process.exit(1);
  });
