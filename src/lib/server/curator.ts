import { supabaseServer } from './supabase';

export interface CurateInput {
  claim: string;
  region_id: string;
  aspect: 'udara' | 'hutan_gambut' | 'air_laut' | 'satwa' | 'sosial' | 'ekonomi';
  user_id: string;
}

export interface CurateResult {
  run_id: string;
  status: 'planning' | 'running' | 'waiting_approval' | 'done' | 'failed';
  plan: AgentPlan | null;
  steps_count: number;
  draft_entry_id: string | null;
  mode: 'local-fallback';
  error?: string;
}

export interface AgentPlan {
  goal: string;
  steps: string[];
  estimated_duration: string;
}

const MAX_ARTICLE_LENGTH = 5000;

function sanitizeContent(content: string): string {
  const stripped = content
    .replace(/```[\s\S]*?```/g, '')
    .replace(/#+\s/g, '')
    .replace(/\*\*/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .slice(0, MAX_ARTICLE_LENGTH);
  
  return stripped;
}

async function createAgentRun(input: CurateInput): Promise<string> {
  const { data, error } = await supabaseServer
    .from('agent_runs')
    .insert({
      trigger: 'manual',
      task: `Verify claim: "${input.claim.slice(0, 100)}..." in ${input.region_id}`,
      region_id: input.region_id,
      aspects: [input.aspect],
      status: 'planning',
      started_by: input.user_id,
      created_at: new Date().toISOString(),
    })
    .select('id')
    .single();

  if (error) {
    console.error('[CURATOR] Failed to create agent_run:', error);
    throw new Error(`Failed to create agent run: ${error.message}`);
  }
  if (!data) {
    throw new Error('Failed to create agent run: no data returned');
  }
  return data.id;
}

async function generatePlan(runId: string, input: CurateInput): Promise<AgentPlan> {
  const plan: AgentPlan = {
    goal: `Verify claim about ${input.aspect} in ${input.region_id}: "${input.claim}"`,
    steps: [
      '1. Search existing entries in database',
      '2. Get environmental data (hotspots/air quality)',
      '3. Cross-check with multiple sources',
      '4. Classify credibility (A/B/C/D)',
      '5. Draft entry with evidence',
      '6. Request moderator approval',
    ],
    estimated_duration: '1-2 minutes',
  };

  await supabaseServer
    .from('agent_runs')
    .update({ plan, status: 'running' })
    .eq('id', runId);

  return plan;
}

async function logStep(
  runId: string,
  idx: number,
  kind: 'plan' | 'tool_call' | 'tool_result' | 'summary',
  data: {
    tool?: string;
    args?: Record<string, unknown>;
    result?: Record<string, unknown>;
    duration_ms?: number;
  }
): Promise<void> {
  await supabaseServer.from('agent_steps').insert({
    run_id: runId,
    idx,
    kind,
    tool: data.tool || null,
    args: data.args || null,
    result: data.result || null,
    duration_ms: data.duration_ms || null,
    created_at: new Date().toISOString(),
  });

  await supabaseServer
    .from('agent_runs')
    .update({ step_count: idx + 1 })
    .eq('id', runId);
}

async function tool_search_entries(params: {
  region_id: string;
  aspect: string;
  keywords?: string[];
  limit?: number;
}) {
  const { region_id, aspect, keywords = [], limit = 10 } = params;

  let query = supabaseServer
    .from('entries')
    .select('id, title, summary, credibility, event_time, reasoning')
    .eq('region_id', region_id)
    .eq('aspect', aspect)
    .eq('status', 'approved')
    .order('event_time', { ascending: false })
    .limit(limit);

  if (keywords.length > 0) {
    const keyword = keywords[0];
    query = query.ilike('title', `%${keyword}%`);
  }

  const { data, error } = await query;
  if (error) throw error;

  return {
    count: data?.length || 0,
    entries: data || [],
    summary: `Found ${data?.length || 0} relevant entries in ${region_id}`,
  };
}

async function tool_get_hotspots(params: {
  region_id: string;
  days_back?: number;
}) {
  const { region_id, days_back = 7 } = params;

  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days_back);

  const { data, count } = await supabaseServer
    .from('hotspots')
    .select('id, lat, lng, acq_time, confidence, frp', { count: 'exact' })
    .eq('region_id', region_id)
    .gte('acq_time', cutoffDate.toISOString())
    .order('acq_time', { ascending: false })
    .limit(100);

  return {
    count: count || 0,
    hotspots: data || [],
    summary: `Found ${count || 0} fire hotspots in ${region_id} (last ${days_back} days)`,
  };
}

async function tool_get_air_quality(params: {
  region_id: string;
  days_back?: number;
}) {
  const { region_id, days_back = 7 } = params;

  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days_back);

  const { data } = await supabaseServer
    .from('observations')
    .select('indicator_id, value, observed_at')
    .eq('region_id', region_id)
    .gte('observed_at', cutoffDate.toISOString())
    .order('observed_at', { ascending: false })
    .limit(10);

  if (!data || data.length === 0) {
    return {
      count: 0,
      latest_value: null,
      summary: `No air quality data available for ${region_id}`,
    };
  }

  const latestValue = data[0].value;

  return {
    count: data.length,
    latest_value: latestValue,
    observations: data,
    summary: `Latest value in ${region_id}: ${latestValue}`,
  };
}

function classifyCredibilityLocal(evidence: {
  entries_count: number;
  entries_credibility: Record<string, number>;
  hotspots_count?: number;
  air_value?: number | null;
}): {
  label: 'A' | 'B' | 'C' | 'D';
  reasoning: string;
  confidence: number;
} {
  const { entries_count, entries_credibility, hotspots_count, air_value } = evidence;

  const hasMultipleVerified = (entries_credibility['A'] || 0) >= 2;
  const hasEnvironmentalData = (hotspots_count && hotspots_count > 0) || (air_value !== null && air_value !== undefined);

  if (hasMultipleVerified && hasEnvironmentalData) {
    return {
      label: 'A',
      reasoning: `Verified by ${entries_credibility['A']} trusted sources with supporting environmental data (${hotspots_count || 0} hotspots, value: ${air_value || 'N/A'})`,
      confidence: 0.9,
    };
  }

  const hasVerifiedSource = (entries_credibility['A'] || 0) >= 1 || (entries_credibility['B'] || 0) >= 1;
  if (hasVerifiedSource) {
    return {
      label: 'B',
      reasoning: `Supported by ${entries_count} existing entries. Single verified source.`,
      confidence: 0.7,
    };
  }

  if (entries_count > 0) {
    return {
      label: 'C',
      reasoning: `Found ${entries_count} related entries, but requires further verification.`,
      confidence: 0.5,
    };
  }

  return {
    label: 'D',
    reasoning: 'No supporting evidence found in database. Cannot verify claim.',
    confidence: 0.3,
  };
}

async function tool_draft_entry(params: {
  run_id: string;
  title: string;
  summary: string;
  aspect: string;
  region_id: string;
  event_time: string;
  credibility: 'A' | 'B' | 'C' | 'D';
  reasoning: string;
  confidence: number;
  severity?: number;
}) {
  const {
    run_id,
    title,
    summary,
    aspect,
    region_id,
    event_time,
    credibility,
    reasoning,
    confidence,
    severity = 3,
  } = params;

  const { data, error } = await supabaseServer
    .from('entries')
    .insert({
      title,
      summary: sanitizeContent(summary),
      aspect,
      region_id,
      event_time,
      severity,
      credibility,
      confidence,
      reasoning: sanitizeContent(reasoning),
      status: 'pending',
      is_sensitive: false,
      run_id,
      created_at: new Date().toISOString(),
    })
    .select('id')
    .single();

  if (error) throw new Error(`Failed to create draft entry: ${error.message}`);

  return {
    entry_id: data.id,
    status: 'pending',
    summary: `Draft entry created: "${title.slice(0, 50)}..." (${credibility})`,
  };
}

async function tool_request_approval(params: {
  run_id: string;
  entry_id: string;
  reason: string;
}) {
  const { run_id, entry_id, reason } = params;

  await supabaseServer
    .from('agent_runs')
    .update({ status: 'waiting_approval' })
    .eq('id', run_id);

  return {
    status: 'waiting_approval',
    entry_id,
    message: `Execution halted. Waiting for moderator approval. Reason: ${reason}`,
  };
}

async function runLocalFallback(runId: string, input: CurateInput): Promise<CurateResult> {
  let stepIdx = 0;
  const startTime = Date.now();

  try {
    await logStep(runId, stepIdx++, 'tool_call', {
      tool: 'search_entries',
      args: { region_id: input.region_id, aspect: input.aspect },
      duration_ms: Date.now() - startTime,
    });

    const entriesResult = await tool_search_entries({
      region_id: input.region_id,
      aspect: input.aspect,
      keywords: [input.claim.split(' ')[0]],
    });

    await logStep(runId, stepIdx++, 'tool_result', {
      tool: 'search_entries',
      result: { count: entriesResult.count },
      duration_ms: Date.now() - startTime,
    });

    let hotspotsCount = 0;
    let airValue: number | null = null;

    if (input.aspect === 'hutan_gambut') {
      await logStep(runId, stepIdx++, 'tool_call', {
        tool: 'get_hotspots',
        args: { region_id: input.region_id },
        duration_ms: Date.now() - startTime,
      });

      const hotspotsResult = await tool_get_hotspots({ region_id: input.region_id });
      hotspotsCount = hotspotsResult.count;

      await logStep(runId, stepIdx++, 'tool_result', {
        tool: 'get_hotspots',
        result: { count: hotspotsCount },
        duration_ms: Date.now() - startTime,
      });
    } else if (input.aspect === 'udara') {
      await logStep(runId, stepIdx++, 'tool_call', {
        tool: 'get_air_quality',
        args: { region_id: input.region_id },
        duration_ms: Date.now() - startTime,
      });

      const airResult = await tool_get_air_quality({ region_id: input.region_id });
      airValue = airResult.latest_value;

      await logStep(runId, stepIdx++, 'tool_result', {
        tool: 'get_air_quality',
        result: { latest_value: airValue },
        duration_ms: Date.now() - startTime,
      });
    }

    const credibilityCount: Record<string, number> = {};
    entriesResult.entries.forEach((e: { credibility: string }) => {
      credibilityCount[e.credibility] = (credibilityCount[e.credibility] || 0) + 1;
    });

    const classification = classifyCredibilityLocal({
      entries_count: entriesResult.count,
      entries_credibility: credibilityCount,
      hotspots_count: hotspotsCount,
      air_value: airValue,
    });

    await logStep(runId, stepIdx++, 'tool_call', {
      tool: 'classify_credibility',
      args: { mode: 'local-fallback' },
      duration_ms: Date.now() - startTime,
    });

    await logStep(runId, stepIdx++, 'tool_result', {
      tool: 'classify_credibility',
      result: classification as unknown as Record<string, unknown>,
      duration_ms: Date.now() - startTime,
    });

    await logStep(runId, stepIdx++, 'tool_call', {
      tool: 'draft_entry',
      args: { title: input.claim.slice(0, 100) },
      duration_ms: Date.now() - startTime,
    });

    const draftResult = await tool_draft_entry({
      run_id: runId,
      title: `[Local Verification] ${input.claim.slice(0, 80)}`,
      summary: `Automated verification result: ${classification.reasoning}`,
      aspect: input.aspect,
      region_id: input.region_id,
      event_time: new Date().toISOString(),
      credibility: classification.label,
      reasoning: classification.reasoning,
      confidence: classification.confidence,
      severity: 3,
    });

    await logStep(runId, stepIdx++, 'tool_result', {
      tool: 'draft_entry',
      result: { entry_id: draftResult.entry_id },
      duration_ms: Date.now() - startTime,
    });

    await logStep(runId, stepIdx++, 'tool_call', {
      tool: 'request_approval',
      args: { entry_id: draftResult.entry_id },
      duration_ms: Date.now() - startTime,
    });

    await tool_request_approval({
      run_id: runId,
      entry_id: draftResult.entry_id,
      reason: 'Automated verification complete (local fallback mode)',
    });

    await logStep(runId, stepIdx++, 'tool_result', {
      tool: 'request_approval',
      result: { status: 'waiting_approval' },
      duration_ms: Date.now() - startTime,
    });

    await logStep(runId, stepIdx++, 'summary', {
      result: {
        total_steps: stepIdx,
        duration_ms: Date.now() - startTime,
        mode: 'local-fallback',
        classification: classification.label,
      },
    });

    return {
      run_id: runId,
      status: 'waiting_approval',
      plan: null,
      steps_count: stepIdx,
      draft_entry_id: draftResult.entry_id,
      mode: 'local-fallback',
    };
  } catch (error) {
    await supabaseServer
      .from('agent_runs')
      .update({ status: 'failed', error: (error as Error).message })
      .eq('id', runId);

    throw error;
  }
}

export async function curate(input: CurateInput): Promise<CurateResult> {
  console.log(`[CURATOR] Starting verification for: ${input.claim.slice(0, 50)}...`);

  const runId = await createAgentRun(input);
  const plan = await generatePlan(runId, input);

  await logStep(runId, 0, 'plan', {
    result: plan as unknown as Record<string, unknown>,
  });

  console.log(`[CURATOR] Running in local-fallback mode for ${runId}`);

  return await runLocalFallback(runId, input);
}