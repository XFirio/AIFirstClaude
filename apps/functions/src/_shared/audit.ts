import { db, FieldValue } from './admin';
import type { AuditActionType, AuditEntityType } from './types';

export interface LogAuditParams {
  actorAdminId: string;
  actorName: string;
  actionType: AuditActionType;
  entityType: AuditEntityType;
  entityId: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  description: string;
  ip?: string;
}

export async function logAudit(params: LogAuditParams): Promise<void> {
  await db.collection('auditLogs').add({
    ...params,
    createdAt: FieldValue.serverTimestamp(),
  });
}
