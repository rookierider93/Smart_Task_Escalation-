export interface NotificationPayload {
  managerId: number | null;
  taskId: number;
  title: string;
  assigneeId: number | null;
  dueDate: string;
}

export async function notifyManager(payload: NotificationPayload): Promise<void> {
  const managerLabel = payload.managerId ? `Manager ${payload.managerId}` : 'Unassigned manager';
  console.log(
    `[Notification] ${managerLabel} notified for task #${payload.taskId}: "${payload.title}" due ${payload.dueDate}`
  );
}
