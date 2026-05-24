# Architecture Design: Smart Task Escalation Engine

## System Overview
The Smart Task Escalation Engine is a lightweight modular monolith embedded in the Task Management platform to automatically detect overdue work, escalate it to managers, and capture audit metadata.

## Modular Monolith Structure
- **src/services/escalation-engine.ts**: Core escalation detection, escalation creation, and audit logging.
- **src/shared/db.ts**: SQLite connection and query helper module.
- **src/shared/notifications.ts**: Mock notification service with manager alert logging.
- **src/server.ts**: Express backend API layer.
- **frontend/**: Next.js user interface for task creation, escalation review, and escalation scan.

## Data Flow
1. Frontend sends task or escalation requests to the Express API.
2. API persists `tasks`, `escalations`, and `audit_logs` in SQLite.
3. The Escalation Engine scans overdue tasks and creates escalations.
4. Notifications are emitted to managers and recorded by the notification service.

## Frontend ↔ Backend Interaction
- Frontend uses REST API calls to interact with the backend.
- The dashboard loads tasks and escalations from `GET /tasks` and `GET /escalations`.
- Users can create tasks via `POST /tasks`.
- Escalation scans and notification triggers invoke `POST /check-escalations` and `POST /notifications/trigger`.

## Authentication Approach
- Current prototype uses a trusted local environment with no user authentication.
- For production, authentication would be added at the API layer using JWTs or a session-based identity provider, and manager delivery would use authenticated notification channels.

## Database Entities
- **Tasks**: `id, title, status, due_date, assignee_id, manager_id`
- **Escalations**: `id, task_id, escalated_at, status`
- **AuditLogs**: `id, action, timestamp, metadata`

## External Integrations
- **SQLite**: Local persisted data store.
- **Notifications**: Mock manager notification service for console alerting.
- **Future integration**: Slack or email provider for real manager delivery.

## Build vs Buy Decisions
- **Scanner:** Build in-app scanning instead of a managed scheduler for local development speed.
- **Database:** SQLite instead of a managed cloud DB to reduce setup overhead and support the prototype environment.
