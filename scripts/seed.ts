import { config } from 'dotenv';
import { getServiceRoleSupabaseClient } from '../src/lib/server/supabase';
import * as fs from 'fs';
import * as path from 'path';

// Load .env.local first
config({ path: path.join(process.cwd(), '.env.local') });

const GEOJSON_PATH = path.join(process.cwd(), 'public', 'aset', 'peta', 'indonesia-provinsi.geojson');

let supabase: ReturnType<typeof getServiceRoleSupabaseClient>;

try {
  supabase = getServiceRoleSupabaseClient();
} catch (error) {
  if (error instanceof Error) {
    console.error('❌ Failed to initialize Supabase client:');
    console.error('   ' + error.message);
  }
  process.exit(1);
}

interface GeoJSONFeature {
  type: 'Feature';
  geometry: {
    type: 'Polygon' | 'MultiPolygon';
    coordinates: number[][][] | number[][][][];
  };
  properties: {
    name: string;
  };
}

interface GeoJSONFeatureCollection {
  type: 'FeatureCollection';
  features: GeoJSONFeature[];
}

interface BBox {
  north: number;
  south: number;
  east: number;
  west: number;
}

const NAME_TO_SLUG: Record<string, string> = {
  'Aceh': 'aceh',
  'Sumatera Utara': 'sumatera-utara',
  'Sumatera Barat': 'sumatera-barat',
  'Riau': 'riau',
  'Jambi': 'jambi',
  'Sumatera Selatan': 'sumatera-selatan',
  'Bengkulu': 'bengkulu',
  'Lampung': 'lampung',
  'Kepulauan Bangka Belitung': 'kepulauan-bangka-belitung',
  'Kepulauan Riau': 'kepulauan-riau',
  'Jakarta Raya': 'dki-jakarta', 
  'Banten': 'banten',
  'Jawa Barat': 'jawa-barat',
  'Jawa Tengah': 'jawa-tengah',
  'Yogyakarta': 'di-yogyakarta',
  'Jawa Timur': 'jawa-timur',
  'Bali': 'bali',
  'Nusa Tenggara Barat': 'nusa-tenggara-barat',
  'Nusa Tenggara Timur': 'nusa-tenggara-timur',
  'Kalimantan Barat': 'kalimantan-barat',
  'Kalimantan Tengah': 'kalimantan-tengah',
  'Kalimantan Selatan': 'kalimantan-selatan',
  'Kalimantan Timur': 'kalimantan-timur',
  'Kalimantan Utara': 'kalimantan-utara',
  'Sulawesi Utara': 'sulawesi-utara',
  'Sulawesi Tengah': 'sulawesi-tengah',
  'Sulawesi Selatan': 'sulawesi-selatan',
  'Sulawesi Tenggara': 'sulawesi-tenggara',
  'Gorontalo': 'gorontalo',
  'Sulawesi Barat': 'sulawesi-barat',
  'Maluku': 'maluku',
  'Maluku Utara': 'maluku-utara',
  'Papua': 'papua',
  'Papua Barat': 'papua-barat',
};

function calculateBounds(coordinates: number[][][] | number[][][][]): { bbox: BBox; centroid: [number, number] } {
  let minLng = Infinity, maxLng = -Infinity;
  let minLat = Infinity, maxLat = -Infinity;
  let sumLng = 0, sumLat = 0, count = 0;

  function processCoords(coords: number[] | number[][] | number[][][] | number[][][][]) {
    if (typeof coords[0] === 'number') {
      const [lng, lat] = coords as number[];
      minLng = Math.min(minLng, lng);
      maxLng = Math.max(maxLng, lng);
      minLat = Math.min(minLat, lat);
      maxLat = Math.max(maxLat, lat);
      sumLng += lng;
      sumLat += lat;
      count++;
    } else {
      (coords as (number[] | number[][] | number[][][])[]).forEach(processCoords);
    }
  }

  processCoords(coordinates);

  const bbox: BBox = {
    north: maxLat,
    south: minLat,
    east: maxLng,
    west: minLng
  };

  const centroid: [number, number] = [
    sumLat / count,
    sumLng / count
  ];

  return { bbox, centroid };
}

function parseGeoJSON(filePath: string): Map<string, { bbox: BBox; centroid: [number, number] }> {
  console.log(`📖 Reading GeoJSON from: ${filePath}`);
  
  if (!fs.existsSync(filePath)) {
    throw new Error(`GeoJSON file not found: ${filePath}`);
  }

  const raw = fs.readFileSync(filePath, 'utf-8');
  const geojson: GeoJSONFeatureCollection = JSON.parse(raw);

  const regionData = new Map<string, { bbox: BBox; centroid: [number, number] }>();

  for (const feature of geojson.features) {
    const name = feature.properties.name;
    const slug = NAME_TO_SLUG[name];

    if (!slug) {
      console.warn(`⚠️  No slug mapping for: ${name}`);
      continue;
    }

    const { bbox, centroid } = calculateBounds(feature.geometry.coordinates);
    regionData.set(slug, { bbox, centroid });
  }

  console.log(`✅ Parsed ${regionData.size} regions from GeoJSON`);
  return regionData;
}

async function updateRegions(regionData: Map<string, { bbox: BBox; centroid: [number, number] }>) {
  console.log(`\n🔄 Updating regions in database...`);

  let updated = 0;
  let skipped = 0;

  for (const [slug, { bbox, centroid }] of Array.from(regionData.entries())) {
    const { data: existing, error: fetchError } = await supabase
      .from('regions')
      .select('id, bbox, centroid_lat, centroid_lng')
      .eq('id', slug)
      .single();

    if (fetchError) {
      console.warn(`⚠️  Region not found in DB: ${slug}`);
      skipped++;
      continue;
    }

    if (existing.bbox && existing.centroid_lat && existing.centroid_lng) {;
      skipped++;
      continue;
    }

    const { error: updateError } = await supabase
      .from('regions')
      .update({
        bbox,
        centroid_lat: centroid[0],
        centroid_lng: centroid[1]
      })
      .eq('id', slug);

    if (updateError) {
      console.error(`❌ Failed to update ${slug}:`, updateError.message);
    } else {
      console.log(`✅ Updated ${slug}`);
      updated++;
    }
  }

  console.log(`\n📊 Summary: ${updated} updated, ${skipped} skipped`);
}

async function verifySeed() {
  console.log(`\n🔍 Verifying seed data...`);

  const checks = [
    { table: 'regions', expected: 37 },
    { table: 'indicators', expected: 17 },
    { table: 'weights', expected: 18 },
    { table: 'sources', expected: 6 }
  ];

  for (const { table, expected } of checks) {
    const { count, error } = await supabase
      .from(table)
      .select('*', { count: 'exact', head: true });

    if (error) {
      console.error(`❌ Error checking ${table}:`, error.message);
    } else if (count !== expected) {
      console.warn(`⚠️  ${table}: expected ${expected}, got ${count}`);
    } else {
      console.log(`✅ ${table}: ${count} rows`);
    }
  }

  const { data: mvpRegions, error: mvpError } = await supabase
    .from('regions')
    .select('id, name, is_mvp, bbox, centroid_lat, centroid_lng')
    .eq('is_mvp', true);

  if (mvpError) {
    console.error(`❌ Error checking MVP regions:`, mvpError.message);
  } else {
    console.log(`\n📍 MVP Regions:`);
    mvpRegions?.forEach((r) => {
      const hasGeo = r.bbox && r.centroid_lat && r.centroid_lng;
      console.log(`  ${hasGeo ? '✅' : '❌'} ${r.id} (${r.name})`);
    });
  }
}

async function main() {
  console.log(`🌱 ANKARA Database Seed Script\n`);

  try {
    const regionData = parseGeoJSON(GEOJSON_PATH);

    await updateRegions(regionData);

    await verifySeed();

    console.log(`\n✅ Seed completed successfully!`);
  } catch (error) {
    console.error(`\n❌ Seed failed:`, error);
    process.exit(1);
  }
}

main();
