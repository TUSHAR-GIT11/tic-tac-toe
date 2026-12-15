// The `npm:` specifier is resolved by the Supabase Edge/Deno runtime.
// eslint-disable-next-line import/no-unresolved
import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};

const reasons = new Set([
  'technical_issues',
  'no_longer_interested',
  'privacy_security',
  'poor_experience',
  'switching_app',
  'multiple_accounts',
  'other',
  'prefer_not_to_say',
]);

const supabaseUrl = Deno.env.get('SUPABASE_URL');
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? (() => {
  const secretKeys = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (!secretKeys) return undefined;
  try {
    return (JSON.parse(secretKeys) as Record<string, string>).default;
  } catch {
    return undefined;
  }
})();

if (!supabaseUrl || !serviceKey) {
  throw new Error('Supabase server credentials are not configured.');
}

const admin = createClient(supabaseUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

type JsonRecord = Record<string, unknown>;
type StorageObject = { bucket_id: string; name: string };

class DeletionError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

function getRecentPasswordTimestamp(claims: JsonRecord): number | null {
  if (!Array.isArray(claims.amr)) return null;
  const passwordEntry = claims.amr.find((entry: unknown) => {
    return isRecord(entry) && entry.method === 'password' && typeof entry.timestamp === 'number';
  });
  if (!isRecord(passwordEntry) || typeof passwordEntry.timestamp !== 'number') return null;
  return passwordEntry.timestamp;
}

async function authenticateRecentPassword(request: Request): Promise<{ id: string; email: string }> {
  const authorization = request.headers.get('authorization') ?? '';
  const tokenMatch = /^Bearer\s+(.+)$/i.exec(authorization);
  if (!tokenMatch) throw new DeletionError('Sign in again before deleting your account.', 401);
  const accessToken = tokenMatch[1];

  // getClaims verifies the JWT signature; getUser also confirms the session
  // against Auth and supplies the server-derived user ID.
  const [{ data: claimsData, error: claimsError }, { data: userData, error: userError }] = await Promise.all([
    admin.auth.getClaims(accessToken),
    admin.auth.getUser(accessToken),
  ]);
  if (claimsError || userError || !claimsData?.claims || !userData.user) {
    throw new DeletionError('Your session is invalid. Sign in again.', 401);
  }

  const claims = claimsData.claims as JsonRecord;
  if (claims.role !== 'authenticated' || claims.sub !== userData.user.id) {
    throw new DeletionError('This request is not authorized.', 403);
  }

  const passwordTimestamp = getRecentPasswordTimestamp(claims);
  const now = Math.floor(Date.now() / 1000);
  if (
    passwordTimestamp === null ||
    passwordTimestamp > now + 30 ||
    now - passwordTimestamp > 300
  ) {
    throw new DeletionError('Please verify your password again, then retry deletion.', 401);
  }
  if (typeof userData.user.email !== 'string' || userData.user.email.length === 0) {
    throw new DeletionError('Your account email could not be verified.', 503);
  }
  return { id: userData.user.id, email: userData.user.email };
}

async function updateAuditStatus(auditId: number, status: 'Failed' | 'Completed'): Promise<void> {
  const { error } = await admin
    .from('account_deletion_logs')
    .update({ status })
    .eq('id', auditId);
  if (error) throw new Error(`Could not update account deletion audit status: ${error.message}`);
}

async function removeOwnedStorage(userId: string): Promise<void> {
  let cursor: { bucket: string; name: string } | null = null;

  // Bound work per invocation. On failure, the user can re-authenticate and
  // retry; already removed objects will no longer appear in the next scan.
  for (let page = 0; page < 40; page += 1) {
    const { data, error } = await admin.rpc('list_account_deletion_storage_objects', {
      p_user_id: userId,
      p_after_bucket: cursor?.bucket ?? null,
      p_after_name: cursor?.name ?? null,
      p_limit: 500,
    });
    if (error || !Array.isArray(data)) {
      throw new DeletionError('Could not list your Storage files. Retry account deletion.', 503);
    }
    const objects = data as StorageObject[];
    if (objects.length === 0) return;

    const grouped = new Map<string, string[]>();
    for (const object of objects) {
      if (typeof object.bucket_id !== 'string' || typeof object.name !== 'string') {
        throw new DeletionError('Storage returned an invalid object listing.', 503);
      }
      const paths = grouped.get(object.bucket_id) ?? [];
      paths.push(object.name);
      grouped.set(object.bucket_id, paths);
    }
    for (const [bucket, paths] of grouped) {
      const { error: removeError } = await admin.storage.from(bucket).remove(paths);
      if (removeError) {
        throw new DeletionError('Could not remove all Storage files. Retry account deletion.', 503);
      }
    }
    const lastObject = objects[objects.length - 1];
    cursor = { bucket: lastObject.bucket_id, name: lastObject.name };
  }

  throw new DeletionError('Storage cleanup is still in progress. Re-verify your password and retry.', 503);
}

async function deleteAuthUser(userId: string): Promise<void> {
  const { error: deleteError } = await admin.auth.admin.deleteUser(userId, false);
  if (!deleteError) return;

  // A retry may arrive after Auth deleted the user but the prior response was
  // lost. Treat only a confirmed missing Auth user as completed.
  const { error: lookupError } = await admin.auth.admin.getUserById(userId);
  if (lookupError?.status === 404) return;
  throw new DeletionError('Supabase Auth could not delete the account. Retry deletion.', 503);
}

export async function handleRequest(request: Request): Promise<Response> {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);

  try {
    const user = await authenticateRecentPassword(request);
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new DeletionError('Invalid request body.');
    }
    if (
      !isRecord(body) ||
      body.confirmation !== 'DELETE' ||
      typeof body.reason !== 'string' ||
      !reasons.has(body.reason)
    ) {
      throw new DeletionError('Confirm deletion and choose a valid reason.');
    }

    const { data: audit, error: auditError } = await admin
      .from('account_deletion_logs')
      .insert({ user_id: user.id, email: user.email, reason: body.reason, status: 'Pending' })
      .select('id')
      .single();
    if (auditError || !audit || typeof audit.id !== 'number') {
      throw new DeletionError('Could not create the account deletion audit record. No account data was deleted.', 503);
    }

    try {
      const { error: cleanupError } = await admin.rpc('prepare_account_deletion_data', {
        p_user_id: user.id,
      });
      if (cleanupError) {
        throw new DeletionError('Personal data cleanup failed. No Auth account was deleted.', 503);
      }

      await removeOwnedStorage(user.id);
      await deleteAuthUser(user.id);
      await updateAuditStatus(audit.id, 'Completed');
      return json({ deleted: true });
    } catch (error) {
      try {
        await updateAuditStatus(audit.id, 'Failed');
      } catch (auditUpdateError) {
        console.error('Failed to update account deletion audit record.', auditUpdateError);
      }
      throw error;
    }
  } catch (error) {
    if (error instanceof DeletionError) {
      return json({ error: error.message }, error.status);
    }
    return json({ error: 'Account deletion failed. You can retry after verifying your password again.' }, 503);
  }
}

if (import.meta.main) Deno.serve(handleRequest);
