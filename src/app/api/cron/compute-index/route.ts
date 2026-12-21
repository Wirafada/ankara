import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/server/supabase';
import { verifyCronAuth } from '@/lib/server/cron-auth';
import { computeAndSaveIndex, computeTotalIndexForRegion } from '@/lib/server/compute-index';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

type Aspect = 'udara' | 'hutan_gambut' | 'air_laut' | 'satwa' | 'sosial' | 'ekonomi';

const ASPECTS: Aspect[] = ['udara', 'hutan_gambut', 'air_laut', 'satwa', 'sosial', 'ekonomi'];

export async function GET(request: NextRequest) {
  const authError = verifyCronAuth(request);
  if (authError) return authError;

  console.log('[CRON] Starting compute-index...');

  const startTime = Date.now();

  try {
    const { data: regions, error: regionsError } = await supabaseServer
      .from('regions')
      .select('id, name')
      .eq('is_mvp', true);

    if (regionsError) {
      throw regionsError;
    }

    if (!regions || regions.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'No MVP regions found',
      });
    }

    console.log(`[CRON] Computing index for ${regions.length} MVP regions...`);

    const results: Record<string, unknown> = {};
    let totalComputed = 0;
    let totalFailed = 0;

    for (const region of regions) {
      const regionResults: Record<string, unknown> = {};

      for (const aspect of ASPECTS) {
        try {
          const result = await computeAndSaveIndex(region.id, aspect);
          regionResults[aspect] = {
            value: result.value,
            coverage: result.coverage,
          };

          if (result.success) {
            totalComputed++;
          } else {
            totalFailed++;
          }
        } catch (error) {
          console.error(`[CRON] Error computing ${region.id}/${aspect}:`, error);
          regionResults[aspect] = {
            error: error instanceof Error ? error.message : 'Unknown error',
          };
          totalFailed++;
        }
      }

      try {
        const totalResult = await computeTotalIndexForRegion(region.id);
        regionResults['_total'] = {
          value: totalResult.value,
          coverage: totalResult.coverage,
        };
        totalComputed++;
      } catch (error) {
        console.error(`[CRON] Error computing total index for ${region.id}:`, error);
        regionResults['_total'] = {
          error: error instanceof Error ? error.message : 'Unknown error',
        };
        totalFailed++;
      }

      results[region.id] = regionResults;
    }

    const duration = Date.now() - startTime;

    console.log(`[CRON] Compute-index completed in ${duration}ms. Computed: ${totalComputed}, Failed: ${totalFailed}`);

    return NextResponse.json({
      success: true,
      stats: {
        regions: regions.length,
        aspects: ASPECTS.length,
        computed: totalComputed,
        failed: totalFailed,
        duration_ms: duration,
      },
      results,
    });
  } catch (error) {
    console.error('[CRON] Error in compute-index:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}