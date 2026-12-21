import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/server/supabase';
import { verifyCronAuth } from '@/lib/server/cron-auth';
import { subDays } from 'date-fns';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface HotspotData {
  latitude: number;
  longitude: number;
  acq_time: string;
  satellite: string;
  confidence: string;
  frp: number;
}

function generateMockHotspots(regionId: string, count: number): HotspotData[] {
  const baseCoords: Record<string, [number, number]> = {
    'kalimantan-tengah': [-1.6814, 113.3823],
    'dki-jakarta': [-6.2088, 106.8456],
    'jawa-barat': [-6.9147, 107.6098],
  };

  const [baseLat, baseLng] = baseCoords[regionId] || [0, 0];
  const hotspots: HotspotData[] = [];

  for (let i = 0; i < count; i++) {
    const lat = baseLat + (Math.random() - 0.5) * 1.0;
    const lng = baseLng + (Math.random() - 0.5) * 1.0;
    
    const hoursAgo = Math.floor(Math.random() * 24);
    const acqTime = subDays(new Date(), hoursAgo / 24);

    hotspots.push({
      latitude: parseFloat(lat.toFixed(6)),
      longitude: parseFloat(lng.toFixed(6)),
      acq_time: acqTime.toISOString(),
      satellite: Math.random() > 0.5 ? 'Terra' : 'Aqua',
      confidence: Math.random() > 0.3 ? 'high' : 'nominal',
      frp: parseFloat((Math.random() * 100 + 10).toFixed(2)),
    });
  }

  return hotspots;
}

/**
 * Find nearest region for given coordinates.
 * Simplified implementation - in production use PostGIS ST_Contains or ST_Distance.
 * 
 * Note: Currently unused, but kept for future use when processing real NASA FIRMS data.
 */
// async function findNearestRegion(lat: number, lng: number): Promise<string | null> {
//   const { data: regions } = await supabaseServer
//     .from('regions')
//     .select('id, centroid_lat, centroid_lng')
//     .not('centroid_lat', 'is', null)
//     .not('centroid_lng', 'is', null);

//   if (!regions || regions.length === 0) {
//     return null;
//   }

//   // Find nearest by Euclidean distance (simple approximation)
//   let minDistance = Infinity;
//   let nearestRegion: string | null = null;

//   regions.forEach(region => {
//     const distance = Math.sqrt(
//       Math.pow(lat - (region.centroid_lat ?? 0), 2) +
//       Math.pow(lng - (region.centroid_lng ?? 0), 2)
//     );

//     if (distance < minDistance) {
//       minDistance = distance;
//       nearestRegion = region.id;
//     }
//   });

//   return nearestRegion;
// }

export async function GET(request: NextRequest) {
  // Verify cron auth
  const authError = verifyCronAuth(request);
  if (authError) return authError;

  console.log('[CRON] Starting ingest-hotspots...');

  try {
    const { data: mvpRegions } = await supabaseServer
      .from('regions')
      .select('id, name')
      .eq('is_mvp', true);

    if (!mvpRegions || mvpRegions.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'No MVP regions found',
      });
    }

    let totalImported = 0;
    let totalSkipped = 0;
    let totalErrors = 0;

    for (const region of mvpRegions) {
      const count = Math.floor(Math.random() * 11) + 5;
      const mockHotspots = generateMockHotspots(region.id, count);

      console.log(`[CRON] Processing ${mockHotspots.length} hotspots for ${region.name}...`);

      for (const hotspot of mockHotspots) {
        try {
          const { data: existing } = await supabaseServer
            .from('hotspots')
            .select('id')
            .eq('region_id', region.id)
            .eq('lat', hotspot.latitude)
            .eq('lng', hotspot.longitude)
            .eq('acq_time', hotspot.acq_time)
            .single();

          if (existing) {
            totalSkipped++;
            continue;
          }

          const { error } = await supabaseServer
            .from('hotspots')
            .insert({
              region_id: region.id,
              lat: hotspot.latitude,
              lng: hotspot.longitude,
              acq_time: hotspot.acq_time,
              satellite: hotspot.satellite,
              confidence: hotspot.confidence,
              frp: hotspot.frp,
            });

          if (error) {
            console.error('[CRON] Error inserting hotspot:', error);
            totalErrors++;
          } else {
            totalImported++;
          }
        } catch (error) {
          console.error('[CRON] Error processing hotspot:', error);
          totalErrors++;
        }
      }
    }

    console.log(`[CRON] Hotspots ingested: ${totalImported}, skipped: ${totalSkipped}, errors: ${totalErrors}`);

    return NextResponse.json({
      success: true,
      stats: {
        imported: totalImported,
        skipped: totalSkipped,
        errors: totalErrors,
      },
      regions: mvpRegions.map(r => r.id),
    });
  } catch (error) {
    console.error('[CRON] Error in ingest-hotspots:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}