import { adminJson, requireAdmin } from '@/lib/auth';
import {
  getLastOwnerLoginAt,
  listSecurityAuditLogs,
} from '@/lib/admin-security';
import { getIdleTimeoutMs } from '@/lib/owner-token-crypto';

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.authorized) {
    return adminJson({ error: auth.error }, auth.status);
  }

  const logs = await listSecurityAuditLogs(100);

  return adminJson(
    {
      logs,
      securityStatus: {
        ownerEmail: auth.user.email,
        authMode: 'Environment Variables (Bcrypt + Signed Cookie)',
        idleTimeoutMinutes: Math.floor(getIdleTimeoutMs() / 60000),
        lastLoginAt: getLastOwnerLoginAt(),
        storageMode: 'Stateless Env Auth (In-Memory Audit)',
      },
    },
    200,
    request,
    auth.session
  );
}
