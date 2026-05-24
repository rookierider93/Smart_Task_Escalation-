# Smart Task Escalation Engine

## Capability Overview
The Smart Task Escalation Engine is a full-stack prototype for detecting overdue tasks, automatically creating escalations, and notifying managers when deadlines are missed.

## Business Objective
Reduce project slippage and improve accountability by ensuring overdue work is surfaced to leadership with audit logging and escalation tracking.

## Tech Stack
- **Frontend:** React + Next.js
- **Backend:** Node.js + Express
- **Database:** SQLite
- **Testing:** Jest
- **Development Workflow:** GitHub Copilot / MCP

## Setup Instructions
1. Open a terminal.
2. Navigate to `smart-task-escalation`.
3. Run `npm install`.
4. Create the SQLite file if needed: `touch smart_task.db`.
5. Start the app: `npm run dev`.

## Running Locally
- Backend: http://localhost:4000
- Frontend: http://localhost:3000 (or next available port if 3000 is busy)

## Quickstart Guide
- Create a task: `POST /tasks`
- Check escalations: `POST /check-escalations`
- View escalations: `GET /escalations`
- Trigger notifications: `POST /notifications/trigger`

## Available Endpoints
- `GET /tasks` — list tasks
- `POST /tasks` — create a task
- `GET /escalations` — list escalations
- `POST /check-escalations` — run overdue escalation scan
- `POST /escalations` — create an escalation manually
- `PATCH /escalations/:id` — update escalation status
- `POST /notifications/trigger` — send notifications for pending escalations
