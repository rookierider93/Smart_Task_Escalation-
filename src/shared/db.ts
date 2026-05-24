import sqlite3 from 'sqlite3';

export const DB_PATH = process.env.DB_PATH || 'smart_task.db';

export const db = new sqlite3.Database(
  DB_PATH,
  sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE,
  err => {
    if (err) {
      console.error('Unable to open database:', err);
      process.exit(1);
    }
  }
);

export const initializeDb = (): Promise<void> =>
  new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run(
        `CREATE TABLE IF NOT EXISTS tasks (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          status TEXT NOT NULL,
          due_date TEXT NOT NULL,
          assignee_id INTEGER,
          manager_id INTEGER
        )`,
        err => {
          if (err) reject(err);
        }
      );

      db.run(
        `CREATE TABLE IF NOT EXISTS escalations (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          task_id INTEGER NOT NULL,
          escalated_at TEXT NOT NULL,
          status TEXT NOT NULL
        )`,
        err => {
          if (err) reject(err);
        }
      );

      db.run(
        `CREATE TABLE IF NOT EXISTS audit_logs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          action TEXT NOT NULL,
          timestamp TEXT NOT NULL,
          metadata TEXT
        )`,
        err => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  });

export const all = <T>(sql: string, params: any[] = []): Promise<T[]> =>
  new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows as T[]);
    });
  });

export const get = <T>(sql: string, params: any[] = []): Promise<T> =>
  new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row as T);
    });
  });

export const run = (sql: string, params: any[] = []): Promise<void> =>
  new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve();
    });
  });
