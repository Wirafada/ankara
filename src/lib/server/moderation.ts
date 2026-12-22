import { supabaseServer } from './supabase';

// ============================================================================
// TYPES
// ============================================================================

// JSONB types for agent data
export type AgentPlanJSON = {
  goal?: string;
  steps?: string[];
  estimated_duration?: string;
  [key: string]: unknown;
};

export type AgentStepArgsJSON = {
  region_id?: string;
  aspect?: string;
  keywords?: string;
  url?: string;
  query?: string;
  days?: number;
  [key: string]: unknown;
};

export type AgentStepResultJSON = {
  entries_count?: number;
  verified_count?: number;
  hotspots_count?: number;
  credibility?: string;
  plan?: string;
  [key: string]: unknown;
};

export interface DraftWithEvidence {
  id: string;
  title: string;
  summary: string;
  aspect: string;
  region_id: string;
  event_time: string;
  severity: number | null;
  credibility: string;
  confidence: number | null;
  reasoning: string;
  status: string;
  is_sensitive: boolean;
  run_id: string | null;
  created_at: string;
  updated_at: string;
  
  agent_run?: {
    id: string;
    trigger: string;
    task: string;
    plan: AgentPlanJSON;
    status: string;
    step_count: number;
    started_by: string;
    created_at: string;
  };
  
  agent_steps?: Array<{
    idx: number;
    kind: string;
    tool: string | null;
    args: AgentStepArgsJSON;
    result: AgentStepResultJSON;
    duration_ms: number | null;
  }>;
  
  sources?: Array<{
    id: string;
    url: string;
    title: string | null;
    domain: string | null;
    kind: string;
    published_at: string | null;
  }>;
}

export interface ApprovalAction {
  entry_id: string;
  decision: 'approve' | 'edit_and_approve' | 'reject';
  reason?: string;
  diff?: Record<string, unknown>; 
}

export async function resetApprovalOnEdit(entryId: string): Promise<void> {
  const { error } = await supabaseServer
    .from('entries')
    .update({
      approved_by: null,
      approved_at: null,
      status: 'needs_edit',
      updated_at: new Date().toISOString(),
    })
    .eq('id', entryId);

  if (error) {
    console.error('[MODERATION] Failed to reset approval:', error);
    throw new Error(`Failed to reset approval: ${error.message}`);
  }

  console.log(`[MODERATION] Reset approval for entry ${entryId}`);
}

export async function isModifiedSinceApproval(entryId: string): Promise<boolean> {
  const { data, error } = await supabaseServer
    .from('entries')
    .select('updated_at, approved_at')
    .eq('id', entryId)
    .single();

  if (error || !data) return false;
  
  if (!data.approved_at) return false;
  
  const updatedAt = new Date(data.updated_at);
  const approvedAt = new Date(data.approved_at);
  
  return updatedAt > approvedAt;
}

export async function fetchDraftWithEvidence(entryId: string): Promise<DraftWithEvidence | null> {
  const { data: entry, error: entryError } = await supabaseServer
    .from('entries')
    .select('*')
    .eq('id', entryId)
    .single();

  if (entryError || !entry) {
    console.error('[MODERATION] Entry not found:', entryError);
    return null;
  }

  const result: DraftWithEvidence = entry;

  if (entry.run_id) {
    const { data: agentRun, error: runError } = await supabaseServer
      .from('agent_runs')
      .select('id, trigger, task, plan, status, step_count, started_by, created_at')
      .eq('id', entry.run_id)
      .single();

    if (!runError && agentRun) {
      result.agent_run = agentRun;
    }

    const { data: steps, error: stepsError } = await supabaseServer
      .from('agent_steps')
      .select('idx, kind, tool, args, result, duration_ms')
      .eq('run_id', entry.run_id)
      .order('idx', { ascending: true });

    if (!stepsError && steps) {
      result.agent_steps = steps;
    }
  }

  const { data: entrySources, error: sourcesError } = await supabaseServer
    .from('entry_sources')
    .select(`
      source_id,
      role,
      sources:source_id (
        id,
        url,
        title,
        domain,
        kind,
        published_at
      )
    `)
    .eq('entry_id', entryId);

  if (!sourcesError && entrySources) {
    result.sources = entrySources
      .map((es: { sources: unknown }) => es.sources)
      .filter((s): s is NonNullable<DraftWithEvidence['sources']>[number] => Boolean(s));
  }

  return result;
}

export async function fetchModerationQueue(options: {
  limit?: number;
  offset?: number;
  aspect?: string;
  region_id?: string;
}): Promise<{ drafts: DraftWithEvidence[]; total: number }> {
  const { limit = 20, offset = 0, aspect, region_id } = options;

  let query = supabaseServer
    .from('entries')
    .select(`
      *,
      agent_runs!entries_run_id_fkey (
        id,
        trigger,
        task,
        status,
        step_count,
        started_by,
        created_at
      )
    `, { count: 'exact' })
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (aspect) {
    query = query.eq('aspect', aspect);
  }

  if (region_id) {
    query = query.eq('region_id', region_id);
  }

  const { data, error, count } = await query;

  if (error) {
    console.error('[MODERATION] Failed to fetch queue:', error);
    throw new Error(`Failed to fetch moderation queue: ${error.message}`);
  }

  const drafts: DraftWithEvidence[] = (data || []).map((entry: Record<string, unknown>) => ({
    ...entry,
    agent_run: (entry.agent_runs as DraftWithEvidence['agent_run']) || undefined,
  })) as DraftWithEvidence[];

  return {
    drafts,
    total: count || 0,
  };
}

export async function getEntryCreator(entryId: string): Promise<string | null> {
  const { data: entry, error: entryError } = await supabaseServer
    .from('entries')
    .select('run_id')
    .eq('id', entryId)
    .single();

  if (entryError || !entry) {
    return null;
  }

  if (!entry.run_id) {
    console.warn(`[MODERATION] Entry ${entryId} has no run_id - manual entry without creator tracking`);
    return null;
  }

  const { data: agentRun, error: runError } = await supabaseServer
    .from('agent_runs')
    .select('started_by')
    .eq('id', entry.run_id)
    .single();

  if (runError || !agentRun) {
    return null;
  }

  return agentRun.started_by;
}

export async function validateFourEyes(
  entryId: string,
  moderatorId: string
): Promise<{ valid: boolean; reason?: string; creator_id?: string }> {
  const creatorId = await getEntryCreator(entryId);

  if (!creatorId) {
    return {
      valid: false,
      reason: 'Cannot approve entry: creator cannot be verified (manual entry without run_id). Four-eyes principle requires traceable authorship.',
      creator_id: undefined,
    };
  }

  if (creatorId === moderatorId) {
    return {
      valid: false,
      reason: 'Cannot approve your own entry (four-eyes principle)',
      creator_id: creatorId,
    };
  }

  return { valid: true, creator_id: creatorId };
}

export async function executeApproval(
  action: ApprovalAction,
  moderatorId: string
): Promise<{ success: boolean; approval_id?: string; error?: string }> {
  const { entry_id, decision, reason, diff } = action;

  const fourEyesCheck = await validateFourEyes(entry_id, moderatorId);
  if (!fourEyesCheck.valid) {
    return {
      success: false,
      error: fourEyesCheck.reason || 'Four-eyes validation failed',
    };
  }

  if (decision === 'reject' && !reason) {
    return {
      success: false,
      error: 'Reason is required for rejection',
    };
  }

  const { data: entry, error: entryError } = await supabaseServer
    .from('entries')
    .select('id, status, run_id')
    .eq('id', entry_id)
    .single();

  if (entryError || !entry) {
    return {
      success: false,
      error: 'Entry not found',
    };
  }

  const { data: approval, error: approvalError } = await supabaseServer
    .from('approvals')
    .insert({
      kind: 'entry',
      target_id: entry_id,
      requested_by_run: entry.run_id,
      decided_by: moderatorId,
      decision: decision === 'edit_and_approve' ? 'approve' : decision,
      reason: reason || null,
      diff: diff || null,
      decided_at: new Date().toISOString(),
    })
    .select('id')
    .single();

  if (approvalError || !approval) {
    console.error('[MODERATION] Failed to create approval:', approvalError);
    return {
      success: false,
      error: 'Failed to create approval record',
    };
  }

  let newStatus: string;
  let updateData: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  switch (decision) {
    case 'approve':
      newStatus = 'approved';
      updateData.status = newStatus;
      updateData.approved_by = moderatorId;
      updateData.approved_at = new Date().toISOString();
      break;

    case 'edit_and_approve':
      newStatus = 'approved';
      if (diff) {
        updateData = { ...updateData, ...diff };
      }
      updateData.status = newStatus;
      updateData.approved_by = moderatorId;
      updateData.approved_at = new Date().toISOString();
      break;

    case 'reject':
      newStatus = 'rejected';
      updateData.status = newStatus;
      updateData.approved_by = null;
      updateData.approved_at = null;
      break;

    default:
      return {
        success: false,
        error: 'Invalid decision',
      };
  }

  const { error: updateError } = await supabaseServer
    .from('entries')
    .update(updateData)
    .eq('id', entry_id);

  if (updateError) {
    console.error('[MODERATION] Failed to update entry:', updateError);
    return {
      success: false,
      error: 'Failed to update entry status',
    };
  }

  console.log(
    `[MODERATION] ✅ Entry ${entry_id} ${decision}ed by moderator ${moderatorId}`
  );

  return {
    success: true,
    approval_id: approval.id,
  };
}