import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/server/supabase';
import { verifyCronAuth } from '@/lib/server/cron-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface OpenAQMeasurement {
  parameter: string;
  value: number;
  date: {
    utc: string;
  };
  coordinates: {
    latitude: number;
    longitude: number;
  };
  country: string;
  city: string;
}

interface OpenAQResponse {
  results: OpenAQMeasurement[];
}

async function fetchOpenAQData(country = 'ID', limit = 100): Promise<OpenAQMeasurement[]> {
  try {
    const url = `https://api.openaq.org/v2/latest?country=${country}&limit=${limit}&parameter=pm25&parameter=pm10`;
    
    console.log(`[CRON] Fetching OpenAQ data: ${url}`);
    
    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`OpenAQ API error: ${response.status} ${response.statusText}`);
    }

    const data: OpenAQResponse = await response.json();
    
    const measurements: OpenAQMeasurement[] = [];
    
    const results = data.results as unknown[];
    results?.forEach((resultItem) => {
      const result = resultItem as {
        measurements?: unknown[];
        date?: { utc: string };
        coordinates?: { latitude: number; longitude: number };
        country?: string;
        city?: string;
      };
      
      const resultMeasurements = result.measurements;
      resultMeasurements?.forEach((measurementItem) => {
        const measurement = measurementItem as {
          parameter?: string;
          value?: number;
          lastUpdated?: string;
        };
        
        measurements.push({
          parameter: measurement.parameter || '',
          value: measurement.value || 0,
          date: measurement.lastUpdated 
            ? { utc: measurement.lastUpdated } 
            : (result.date || { utc: new Date().toISOString() }),
          coordinates: result.coordinates || { latitude: 0, longitude: 0 },
          country: result.country || '',
          city: result.city || '',
        });
      });
    });

    return measurements;
  } catch (error) {
    console.error('[CRON] Error fetching OpenAQ data:', error);
    return [];
  }
}

async function findNearestRegion(lat: number, lng: number): Promise<string | null> {
  const { data: regions } = await supabaseServer
    .from('regions')
    .select('id, centroid_lat, centroid_lng')
    .not('centroid_lat', 'is', null)
    .not('centroid_lng', 'is', null);

  if (!regions || regions.length === 0) {
    return null;
  }

  let minDistance = Infinity;
  let nearestRegion: string | null = null;

  regions.forEach(region => {
    const distance = Math.sqrt(
      Math.pow(lat - (region.centroid_lat ?? 0), 2) +
      Math.pow(lng - (region.centroid_lng ?? 0), 2)
    );

    if (distance < minDistance) {
      minDistance = distance;
      nearestRegion = region.id;
    }
  });

  return nearestRegion;
}

function mapParameterToIndicator(parameter: string): string | null {
  const mapping: Record<string, string> = {
    'pm25': 'pm25',
    'pm10': 'pm10',
  };

  return mapping[parameter.toLowerCase()] || null;
}

export async function GET(request: NextRequest) {
  const authError = verifyCronAuth(request);
  if (authError) return authError;

  console.log('[CRON] Starting ingest-air...');

  try {
    const measurements = await fetchOpenAQData('ID', 100);

    if (measurements.length === 0) {
      console.warn('[CRON] No measurements fetched from OpenAQ');
      return NextResponse.json({
        success: true,
        stats: {
          imported: 0,
          skipped: 0,
          errors: 0,
        },
        message: 'No data available from OpenAQ',
      });
    }

    console.log(`[CRON] Fetched ${measurements.length} measurements from OpenAQ`);

    let totalImported = 0;
    let totalSkipped = 0;
    let totalErrors = 0;

    for (const measurement of measurements) {
      try {
        const indicatorId = mapParameterToIndicator(measurement.parameter);
        if (!indicatorId) {
          totalSkipped++;
          continue;
        }

        const regionId = await findNearestRegion(
          measurement.coordinates.latitude,
          measurement.coordinates.longitude
        );

        if (!regionId) {
          console.warn(`[CRON] No region found for coords: ${measurement.coordinates.latitude}, ${measurement.coordinates.longitude}`);
          totalSkipped++;
          continue;
        }

        const observedAt = measurement.date.utc;
        const { data: existing } = await supabaseServer
          .from('observations')
          .select('id')
          .eq('indicator_id', indicatorId)
          .eq('region_id', regionId)
          .eq('observed_at', observedAt)
          .single();

        if (existing) {
          totalSkipped++;
          continue;
        }

        const { error } = await supabaseServer
          .from('observations')
          .insert({
            indicator_id: indicatorId,
            region_id: regionId,
            value: measurement.value,
            observed_at: observedAt,
            method: 'api',
          });

        if (error) {
          console.error('[CRON] Error inserting observation:', error);
          totalErrors++;
        } else {
          totalImported++;
        }
      } catch (error) {
        console.error('[CRON] Error processing measurement:', error);
        totalErrors++;
      }
    }

    console.log(`[CRON] Air quality ingested: ${totalImported}, skipped: ${totalSkipped}, errors: ${totalErrors}`);

    return NextResponse.json({
      success: true,
      stats: {
        imported: totalImported,
        skipped: totalSkipped,
        errors: totalErrors,
      },
    });
  } catch (error) {
    console.error('[CRON] Error in ingest-air:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}