import { supabaseServer } from './supabase';
import { type AuthContext } from './auth';

export async function checkFourEyesEntry(
  approverId: string,
  entryId: string
): Promise<boolean> {
  const { data: entry } = await supabaseServer
    .from('entries')
    .select('run_id')
    .eq('id', entryId)
    .single();

  if (!entry || !entry.run_id) {
    return true;
  }

  const { data: agentRun } = await supabaseServer
    .from('agent_runs')
    .select('started_by')
    .eq('id', entry.run_id)
    .single();

  if (!agentRun || !agentRun.started_by) {
    return true;
  }

  return agentRun.started_by !== approverId;
}

export async function checkFourEyesCitizenReport(
  approverId: string,
  reportId: string
): Promise<boolean> {
  const { data: report } = await supabaseServer
    .from('citizen_reports')
    .select('submitted_by')
    .eq('id', reportId)
    .single();

  if (!report || !report.submitted_by) {
    return true;
  }

  return report.submitted_by !== approverId;
}

export async function checkFourEyesFinancial(
  auth: AuthContext,
  transactionId: string
): Promise<{ allowed: boolean; reason?: string }> {
  if (!auth.user || !auth.profile) {
    return { allowed: false, reason: 'Authentication required' };
  }

  if (auth.profile.role === 'admin') {
    return {
      allowed: false,
      reason: 'Admin cannot review financial transactions (conflict of interest)',
    };
  }

  if (auth.profile.role !== 'pemeriksa') {
    return {
      allowed: false,
      reason: 'Only pemeriksa role can review financial transactions',
    };
  }

  const { data: transaction } = await supabaseServer
    .from('ledger')
    .select('submitted_by')
    .eq('id', transactionId)
    .single();

  if (!transaction) {
    return { allowed: false, reason: 'Transaction not found' };
  }

  if (!transaction.submitted_by) {
    return { allowed: true };
  }

  if (transaction.submitted_by === auth.user.id) {
    return {
      allowed: false,
      reason: 'Cannot review your own transaction (four-eyes rule)',
    };
  }

  return { allowed: true };
}

export async function requireFourEyesEntry(
  approverId: string,
  entryId: string
): Promise<Response | null> {
  const allowed = await checkFourEyesEntry(approverId, entryId);

  if (!allowed) {
    return Response.json(
      {
        error: 'Cannot approve your own entry',
        code: 'FOUR_EYES_VIOLATION',
        hint: 'The four-eyes principle requires a different user to approve entries',
      },
      { status: 403 }
    );
  }

  return null;
}

export async function requireFourEyesCitizenReport(
  approverId: string,
  reportId: string
): Promise<Response | null> {
  const allowed = await checkFourEyesCitizenReport(approverId, reportId);

  if (!allowed) {
    return Response.json(
      {
        error: 'Cannot approve your own report',
        code: 'FOUR_EYES_VIOLATION',
        hint: 'The four-eyes principle requires a different user to approve reports',
      },
      { status: 403 }
    );
  }

  return null;
}

export async function requireFourEyesFinancial(
  auth: AuthContext,
  transactionId: string
): Promise<Response | null> {
  const result = await checkFourEyesFinancial(auth, transactionId);

  if (!result.allowed) {
    return Response.json(
      {
        error: result.reason || 'Four-eyes check failed',
        code: 'FOUR_EYES_VIOLATION',
        hint: 'Financial transactions require independent review by pemeriksa role',
      },
      { status: 403 }
    );
  }

  return null;
}