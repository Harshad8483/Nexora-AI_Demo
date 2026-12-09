import { AuditLog } from '../models/AuditLog';

export async function recordAudit(params: {
  organizationId: string;
  actorId?: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  resource: string;
  resourceId?: string;
  details?: string;
}): Promise<void> {
  await AuditLog.create(params);
}
