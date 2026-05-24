import sqlite3 from 'sqlite3';
import { notifyManager } from '../shared/notifications';

export interface TaskRecord {
  id: number;
  title: string;
  status: string;
  due_date: string;
  assignee_id: number | null;
  manager_id: number | null;
}

export class EscalationEngine {
  constructor(private db: sqlite3.Database) {}

  static open(dbPath: string): Promise<sqlite3.Database> {
    return new Promise((resolve, reject) => {
      const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE, err => {
        if (err) {
          reject(err);
        } else {
          resolve(db);
        }
      });
    });
  }

  async detectAndCreateEscalations(): Promise<number> {
    const overdueTasks = await this.fetchOverdueNonEscalatedTasks();
    const now = new Date().toISOString();
    let createdCount = 0;

    for (const task of overdueTasks) {
      await this.insertEscalation(task.id, now);
      await this.insertAuditLog('escalation_created', JSON.stringify({ task_id: task.id, manager_id: task.manager_id, title: task.title }));
      await notifyManager({
        managerId: task.manager_id,
        taskId: task.id,
        title: task.title,
        assigneeId: task.assignee_id,
        dueDate: task.due_date,
      });
      createdCount += 1;
    }

    return createdCount;
  }

  private fetchOverdueNonEscalatedTasks(): Promise<TaskRecord[]> {
    const sql = `
      SELECT t.id, t.title, t.status, t.due_date, t.assignee_id, t.manager_id
      FROM tasks t
      WHERE t.status != 'completed'
        AND date(t.due_date) < date('now')
        AND NOT EXISTS (
          SELECT 1 FROM escalations e WHERE e.task_id = t.id
        )
    `;

    return this.all<TaskRecord>(sql, []);
  }

  private insertEscalation(taskId: number, escalatedAt: string): Promise<void> {
    const sql = `INSERT INTO escalations (task_id, escalated_at, status) VALUES (?, ?, ?)`;
    return this.run(sql, [taskId, escalatedAt, 'pending']);
  }

  private insertAuditLog(action: string, metadata: string): Promise<void> {
    const sql = `INSERT INTO audit_logs (action, timestamp, metadata) VALUES (?, ?, ?)`;
    return this.run(sql, [action, new Date().toISOString(), metadata]);
  }

  private all<T>(sql: string, params: any[]): Promise<T[]> {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows as T[]);
        }
      });
    });
  }

  private run(sql: string, params: any[]): Promise<void> {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function (err) {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }
}
