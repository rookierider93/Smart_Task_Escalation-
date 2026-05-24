const sqlite3 = require('sqlite3');

const DB_PATH = process.env.DB_PATH || 'smart_task.db';
const db = new sqlite3.Database(DB_PATH, sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE, err => {
  if (err) {
    console.error('Database open failed:', err);
    process.exit(1);
  }
});

const run = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });

const all = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });

(async () => {
  await run(
    `CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      status TEXT NOT NULL,
      due_date TEXT NOT NULL,
      assignee_id INTEGER,
      manager_id INTEGER
    )`
  );

  await run(
    `CREATE TABLE IF NOT EXISTS escalations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id INTEGER NOT NULL,
      escalated_at TEXT NOT NULL,
      status TEXT NOT NULL
    )`
  );

  await run(
    `CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      metadata TEXT
    )`
  );

  const overdue = await all(
    `SELECT id FROM tasks WHERE status != 'completed' AND date(due_date) < date('now') AND NOT EXISTS (SELECT 1 FROM escalations e WHERE e.task_id = tasks.id)`
  );

  let created = 0;

  for (const row of overdue) {
    await run(`INSERT INTO escalations (task_id, escalated_at, status) VALUES (?, datetime('now'), 'pending')`, [row.id]);
    await run(`INSERT INTO audit_logs (action, timestamp, metadata) VALUES (?, datetime('now'), ?)`, [
      'escalation_created',
      JSON.stringify({ task_id: row.id }),
    ]);
    created += 1;
  }

  console.log(`Created ${created} escalation${created === 1 ? '' : 's'}`);
  db.close();
})().catch(error => {
  console.error(error);
  process.exit(1);
});
