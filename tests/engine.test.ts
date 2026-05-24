import sqlite3 from 'sqlite3';
import { EscalationEngine } from '../src/services/escalation-engine';

describe('EscalationEngine', () => {
  let db: sqlite3.Database;
  let engine: EscalationEngine;

  beforeEach(done => {
    db = new sqlite3.Database(':memory:', err => {
      if (err) return done(err);

      db.serialize(() => {
        db.run(
          `CREATE TABLE tasks (
            id INTEGER PRIMARY KEY NOT NULL,
            title TEXT NOT NULL,
            status TEXT NOT NULL,
            due_date TEXT NOT NULL,
            assignee_id INTEGER,
            manager_id INTEGER
          )`
        );

        db.run(
          `CREATE TABLE escalations (
            id INTEGER PRIMARY KEY NOT NULL,
            task_id INTEGER NOT NULL,
            escalated_at TEXT NOT NULL,
            status TEXT NOT NULL
          )`
        );

        db.run(
          `CREATE TABLE audit_logs (
            id INTEGER PRIMARY KEY NOT NULL,
            action TEXT NOT NULL,
            timestamp TEXT NOT NULL,
            metadata TEXT
          )`
        );

        db.run(
          `INSERT INTO tasks (id, title, status, due_date, assignee_id, manager_id)
           VALUES
             (1, 'Overdue task example', 'pending', date('now', '-2 days'), 101, 201),
             (2, 'Due today task example', 'pending', date('now'), 102, 202),
             (3, 'Completed task example', 'completed', date('now', '-1 days'), 103, 203)`,
          done
        );
      });
    });
  });

  afterEach(done => {
    db.close(done);
  });

  it('creates an escalation for overdue tasks that are not escalated', async () => {
    engine = new EscalationEngine(db);
    const created = await engine.detectAndCreateEscalations();
    expect(created).toBe(1);

    const rows = await new Promise<any[]>((resolve, reject) => {
      db.all('SELECT task_id, status FROM escalations', [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });

    expect(rows).toHaveLength(1);
    expect(rows[0]).toEqual({ task_id: 1, status: 'pending' });
  });

  it('does not create duplicate escalations when rerun', async () => {
    engine = new EscalationEngine(db);
    await engine.detectAndCreateEscalations();
    const createdAgain = await engine.detectAndCreateEscalations();
    expect(createdAgain).toBe(0);

    const rows = await new Promise<any[]>((resolve, reject) => {
      db.all('SELECT task_id, status FROM escalations', [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });

    expect(rows).toHaveLength(1);
  });
});
