import { adminJson, requireAdmin } from '@/lib/auth';
import {
  getOwnerSecurityRecord,
  listSecurityAuditLogs,
} from '@/lib/admin-security';
import { getIdleTimeoutMs } from '@/lib/owner-token-crypto';

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.authorized) {
    return adminJson({ error: auth.error }, auth.status);
  }

  const [logs, owner] = await Promise.all([
    listSecurityAuditLogs(100),
    getOwnerSecurityRecord(),
  ]);

  return adminJson(
    {
      logs,
      securityStatus: {
        ownerEmail: auth.user.email,
        mfaEnabled: true,
        idleTimeoutMinutes: Math.floor(getIdleTimeoutMs() / 60000),
        remainingBackupCodes: owner?.recoveryCodeHashes.length ?? 0,
        lastLoginAt: owner?.lastLoginAt ?? null,
        setupCompletedAt: owner?.setupCompletedAt ?? null,
        storageMode: owner?.source ?? 'file',
      },
    },
    200,
    request,
    auth.session
  );
}
