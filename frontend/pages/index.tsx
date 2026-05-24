import { useEffect, useState } from 'react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000';

type Task = {
  id: number;
  title: string;
  status: string;
  due_date: string;
  assignee_id: number | null;
  manager_id: number | null;
};

type Escalation = {
  id: number;
  task_id: number;
  escalated_at: string;
  status: string;
};

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [escalations, setEscalations] = useState<Escalation[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({
    title: '',
    due_date: '',
    assignee_id: '',
    manager_id: '',
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [taskRes, escalationRes] = await Promise.all([
        fetch(`${API_BASE}/tasks`),
        fetch(`${API_BASE}/escalations`),
      ]);

      setTasks(await taskRes.json());
      setEscalations(await escalationRes.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const createTask = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const response = await fetch(`${API_BASE}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: form.title,
          due_date: form.due_date,
          assignee_id: form.assignee_id ? Number(form.assignee_id) : null,
          manager_id: form.manager_id ? Number(form.manager_id) : null,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create task');
      }

      setForm({ title: '', due_date: '', assignee_id: '', manager_id: '' });
      setMessage('Task created successfully.');
      await fetchData();
    } catch (error) {
      setMessage(String(error));
    } finally {
      setLoading(false);
    }
  };

  const runEscalationScan = async () => {
    setLoading(true);
    setMessage('');

    try {
      const response = await fetch(`${API_BASE}/check-escalations`, { method: 'POST' });
      const result = await response.json();
      setMessage(`Escalation scan finished: ${result.created} created.`);
      await fetchData();
    } catch (error) {
      setMessage(String(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem' }}>
      <h1>Smart Task Escalation Dashboard</h1>
      <p>Backend: {API_BASE}</p>

      <section style={{ marginBottom: '1.5rem' }}>
        <h2>New Task</h2>
        <form onSubmit={createTask} style={{ display: 'grid', gap: '0.75rem', maxWidth: 450 }}>
          <label>
            Title
            <input
              type="text"
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              required
            />
          </label>

          <label>
            Due Date
            <input
              type="date"
              value={form.due_date}
              onChange={e => setForm({ ...form, due_date: e.target.value })}
              required
            />
          </label>

          <label>
            Assignee ID
            <input
              type="number"
              value={form.assignee_id}
              onChange={e => setForm({ ...form, assignee_id: e.target.value })}
            />
          </label>

          <label>
            Manager ID
            <input
              type="number"
              value={form.manager_id}
              onChange={e => setForm({ ...form, manager_id: e.target.value })}
            />
          </label>

          <button type="submit" disabled={loading}>
            Create Task
          </button>
        </form>
      </section>

      <section style={{ marginBottom: '1.5rem' }}>
        <button onClick={runEscalationScan} disabled={loading}>
          Run Escalation Scan
        </button>
        {message && <p>{message}</p>}
      </section>

      <section style={{ marginBottom: '1.5rem' }}>
        <h2>Open Tasks</h2>
        {loading ? (
          <p>Loading...</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th>Task</th>
                <th>Status</th>
                <th>Due</th>
                <th>Assignee</th>
                <th>Manager</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map(task => (
                <tr key={task.id} style={{ borderTop: '1px solid #ddd' }}>
                  <td>{task.title}</td>
                  <td>{task.status}</td>
                  <td>{task.due_date}</td>
                  <td>{task.assignee_id ?? '-'}</td>
                  <td>{task.manager_id ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section>
        <h2>Escalations</h2>
        {loading ? (
          <p>Loading...</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th>ID</th>
                <th>Task ID</th>
                <th>Escalated At</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {escalations.map(escalation => (
                <tr key={escalation.id} style={{ borderTop: '1px solid #ddd' }}>
                  <td>{escalation.id}</td>
                  <td>{escalation.task_id}</td>
                  <td>{escalation.escalated_at}</td>
                  <td>{escalation.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
