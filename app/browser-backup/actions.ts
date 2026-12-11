'use server';

import { serverAuth } from '../../lib/supabase/server';
import { inspectWorkspace, maxBackupBytes } from './workspace-backup';

const missingTable = '42P01';
const unavailable = 'Account backups need the workspace snapshot database update. Download a backup file instead.';

async function signedInClient() {
  const client = await serverAuth({ writable: true });
  const user = client && (await client.auth.getUser()).data.user;
  return client && user ? { client, user } : null;
}

export async function saveWorkspaceToAccount(json: string): Promise<{ savedAt: string } | { error: string }> {
  if (typeof json !== 'string' || new TextEncoder().encode(json).length > maxBackupBytes) {
    return { error: 'This workspace is larger than the 10 MB backup limit.' };
  }
  try {
    if (!inspectWorkspace(json).items.length) return { error: 'There is no workspace data saved in this browser yet.' };
  } catch {
    return { error: 'The workspace backup is not valid.' };
  }
  const session = await signedInClient();
  if (!session) return { error: 'Sign in again to save your workspace.' };
  const savedAt = new Date().toISOString();
  const { error } = await session.client.from('workspace_snapshots')
    .upsert({ user_id: session.user.id, backup: JSON.parse(json), updated_at: savedAt }, { onConflict: 'user_id' });
  if (error) return { error: error.code === missingTable ? unavailable : 'Your workspace could not be saved. Please try again.' };
  return { savedAt };
}

export async function loadWorkspaceFromAccount(): Promise<{ backup: string; savedAt: string } | { error: string }> {
  const session = await signedInClient();
  if (!session) return { error: 'Sign in again to restore your workspace.' };
  const { data, error } = await session.client.from('workspace_snapshots')
    .select('backup,updated_at').eq('user_id', session.user.id).maybeSingle();
  if (error) return { error: error.code === missingTable ? unavailable : 'Your account workspace could not be loaded.' };
  if (!data) return { error: 'No workspace has been saved to your account yet.' };
  return { backup: JSON.stringify(data.backup), savedAt: data.updated_at };
}
