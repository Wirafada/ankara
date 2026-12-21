import { supabaseServer } from './supabase';
import { subDays } from 'date-fns';

type Aspect = 'udara' | 'hutan_gambut' | 'air_laut' | 'satwa' | 'sosial' | 'ekonomi';

interface Indicator {
  id: string;
  aspect: Aspect;
  name: string;
  unit: string | null;
  higher_is_worse: boolean;
  critical_value: number | null;
}

interface Observation {
  indicator_id: string;
  value: number;
  observed_at: string;
}

interface IndexComponents {
  [indicator_id: string]: {
    value: number;
    normalized: number;
    weight: number;
  };
}

interface ComputeIndexResult {
  value: number | null;
  coverage: number;
  components: IndexComponents;
  weights: Record<string, number>;
}

function normalizeIndicatorValue(
  value: number,
  indicator: Indicator
): number {
  const { higher_is_worse, critical_value } = indicator;

  if (critical_value === null) {
    return higher_is_worse ? Math.max(0, 100 - value) : value;
  }

  if (higher_is_worse) {
    const ratio = value / critical_value;
    return Math.max(0, Math.min(100, (1 - ratio) * 100));
  } else {
    const ratio = value / critical_value;
    return Math.max(0, Math.min(100, ratio * 100));
  }
}

export async function computeIndexForRegion(
  regionId: string,
  aspect: Aspect,
  options?: {
    daysBack?: number;
  }
): Promise<ComputeIndexResult> {
  const daysBack = options?.daysBack ?? 30;
  const cutoffDate = subDays(new Date(), daysBack).toISOString();

  const { data: indicators, error: indicatorsError } = await supabaseServer
    .from('indicators')
    .select('*')
    .eq('aspect', aspect);

  if (indicatorsError) {
    console.error('[COMPUTE_INDEX] Error fetching indicators:', indicatorsError);
    throw indicatorsError;
  }

  if (!indicators || indicators.length === 0) {
    console.warn(`[COMPUTE_INDEX] No indicators found for aspect: ${aspect}`);
    return { value: null, coverage: 0, components: {}, weights: {} };
  }

  const { data: observations, error: observationsError } = await supabaseServer
    .from('observations')
    .select('indicator_id, value, observed_at')
    .eq('region_id', regionId)
    .in('indicator_id', indicators.map(ind => ind.id))
    .gte('observed_at', cutoffDate)
    .order('observed_at', { ascending: false });

  if (observationsError) {
    console.error('[COMPUTE_INDEX] Error fetching observations:', observationsError);
    throw observationsError;
  }

  const latestObservations = new Map<string, Observation>();
  observations?.forEach(obs => {
    if (!latestObservations.has(obs.indicator_id)) {
      latestObservations.set(obs.indicator_id, obs);
    }
  });

  const { data: entries, error: entriesError } = await supabaseServer
    .from('entries')
    .select('severity, credibility, event_time')
    .eq('region_id', regionId)
    .eq('aspect', aspect)
    .eq('status', 'approved')
    .in('credibility', ['A', 'B'])
    .gte('event_time', cutoffDate)
    .order('event_time', { ascending: false })
    .limit(10);

  if (entriesError) {
    console.error('[COMPUTE_INDEX] Error fetching entries:', entriesError);
  }

  let hotspotCount = 0;
  if (aspect === 'hutan_gambut') {
    const { count, error: hotspotsError } = await supabaseServer
      .from('hotspots')
      .select('*', { count: 'exact', head: true })
      .eq('region_id', regionId)
      .gte('acq_time', cutoffDate);

    if (hotspotsError) {
      console.error('[COMPUTE_INDEX] Error fetching hotspots:', hotspotsError);
    } else {
      hotspotCount = count ?? 0;
    }
  }

  const components: IndexComponents = {};
  const originalWeights: Record<string, number> = {};

  indicators.forEach(indicator => {
    const baseWeight = 1 / indicators.length;
    originalWeights[indicator.id] = baseWeight;

    const obs = latestObservations.get(indicator.id);
    if (obs) {
      const normalized = normalizeIndicatorValue(obs.value, indicator as Indicator);
      components[indicator.id] = {
        value: obs.value,
        normalized,
        weight: baseWeight,
      };
    }
  });

  if (aspect === 'hutan_gambut' && hotspotCount > 0) {
    const hotspotIndicator = indicators.find(ind => ind.id === 'hotspot_count');
    if (hotspotIndicator && !components['hotspot_count']) {
      const normalized = normalizeIndicatorValue(hotspotCount, hotspotIndicator as Indicator);
      components['hotspot_count'] = {
        value: hotspotCount,
        normalized,
        weight: 1 / indicators.length,
      };
      latestObservations.set('hotspot_count', {
        indicator_id: 'hotspot_count',
        value: hotspotCount,
        observed_at: new Date().toISOString(),
      });
    }
  }

  if (entries && entries.length > 0) {
    const avgSeverity = entries.reduce((sum, e) => sum + (e.severity ?? 3), 0) / entries.length;
    const sentimentScore = Math.max(0, 100 - ((avgSeverity - 1) / 4) * 100);
    
    components['_sentiment'] = {
      value: avgSeverity,
      normalized: sentimentScore,
      weight: 0.2,
    };
  }

  const indicatorsWithData = Array.from(latestObservations.keys()).length;
  const totalIndicators = indicators.length;
  const coverage = totalIndicators > 0 ? indicatorsWithData / totalIndicators : 0;

  const availableComponents = Object.keys(components);
  if (availableComponents.length === 0) {
    return { value: null, coverage: 0, components: {}, weights: originalWeights };
  }

  const totalWeight = availableComponents.reduce((sum, key) => sum + components[key].weight, 0);
  availableComponents.forEach(key => {
    components[key].weight = components[key].weight / totalWeight;
  });

  const weightedSum = availableComponents.reduce(
    (sum, key) => sum + components[key].normalized * components[key].weight,
    0
  );

  const finalValue = Math.round(weightedSum * 100) / 100; // Round to 2 decimals

  return {
    value: finalValue,
    coverage: Math.round(coverage * 100) / 100,
    components,
    weights: originalWeights,
  };
}

export async function computeAndSaveIndex(
  regionId: string,
  aspect: Aspect
): Promise<{ success: boolean; value: number | null; coverage: number }> {
  try {
    const result = await computeIndexForRegion(regionId, aspect);

    const { error } = await supabaseServer
      .from('index_snapshots')
      .upsert({
        region_id: regionId,
        aspect,
        value: result.value,
        components: result.components as unknown as Record<string, unknown>,
        weights: result.weights,
        coverage: result.coverage,
        computed_at: new Date().toISOString(),
        metadata: {
          formula_version: 'v1.0.0',
          computed_by: 'cron-job',
          timestamp: new Date().toISOString(),
        },
      }, {
        onConflict: 'region_id,aspect',
      });

    if (error) {
      console.error('[COMPUTE_INDEX] Error saving snapshot:', error);
      throw error;
    }

    console.log(`[COMPUTE_INDEX] Saved: ${regionId}/${aspect} = ${result.value} (coverage: ${result.coverage})`);

    return {
      success: true,
      value: result.value,
      coverage: result.coverage,
    };
  } catch (error) {
    console.error(`[COMPUTE_INDEX] Failed for ${regionId}/${aspect}:`, error);
    return {
      success: false,
      value: null,
      coverage: 0,
    };
  }
}

export async function computeTotalIndexForRegion(
  regionId: string
): Promise<{ success: boolean; value: number | null; coverage: number }> {
  const aspects: Aspect[] = ['udara', 'hutan_gambut', 'air_laut', 'satwa', 'sosial', 'ekonomi'];
  
  const { data: weights } = await supabaseServer
    .from('weights')
    .select('aspect, weight')
    .eq('region_id', regionId);

  const weightMap = new Map<Aspect, number>();
  weights?.forEach(w => {
    weightMap.set(w.aspect as Aspect, w.weight);
  });

  const defaultWeight = 1 / aspects.length;

  let totalWeightedSum = 0;
  let totalWeight = 0;
  let aspectsWithData = 0;

  for (const aspect of aspects) {
    const result = await computeIndexForRegion(regionId, aspect);
    
    if (result.value !== null) {
      const weight = weightMap.get(aspect) ?? defaultWeight;
      totalWeightedSum += result.value * weight;
      totalWeight += weight;
      aspectsWithData++;
    }
  }

  if (aspectsWithData === 0) {
    return { success: true, value: null, coverage: 0 };
  }

  const totalValue = totalWeightedSum / totalWeight;
  const totalCoverage = aspectsWithData / aspects.length;

  const { error } = await supabaseServer
    .from('index_snapshots')
    .upsert({
      region_id: regionId,
      aspect: null,
      value: Math.round(totalValue * 100) / 100,
      coverage: Math.round(totalCoverage * 100) / 100,
      components: {},
      weights: Object.fromEntries(weightMap),
      computed_at: new Date().toISOString(),
      metadata: {
        formula_version: 'v1.0.0',
        computed_by: 'cron-job',
        timestamp: new Date().toISOString(),
        aspects_count: aspectsWithData,
      },
    }, {
      onConflict: 'region_id,aspect',
    });

  if (error) {
    console.error('[COMPUTE_INDEX] Error saving total snapshot:', error);
    throw error;
  }

  return {
    success: true,
    value: Math.round(totalValue * 100) / 100,
    coverage: Math.round(totalCoverage * 100) / 100,
  };
}