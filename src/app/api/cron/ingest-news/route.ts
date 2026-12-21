import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/server/supabase';
import { verifyCronAuth } from '@/lib/server/cron-auth';
import Parser from 'rss-parser';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const parser = new Parser({
  timeout: 10000,
  headers: {
    'User-Agent': 'ANKARA/1.0 (+https://ankara.id)',
  },
});

interface RSSFeed {
  name: string;
  url: string;
  publisher: string;
  kind: 'official' | 'media' | 'factcheck';
}

const RSS_FEEDS: RSSFeed[] = [
  {
    name: 'Kompas - Lingkungan',
    url: 'https://www.kompas.com/tag/lingkungan?page=rss',
    publisher: 'Kompas',
    kind: 'media',
  },
  {
    name: 'Detik - Green',
    url: 'https://rss.detik.com/index.php/detikgreen',
    publisher: 'Detik',
    kind: 'media',
  },
  {
    name: 'Antara - Lingkungan',
    url: 'https://www.antaranews.com/rss/lingkungan',
    publisher: 'Antara',
    kind: 'media',
  },
  {
    name: 'Mongabay Indonesia',
    url: 'https://www.mongabay.co.id/feed/',
    publisher: 'Mongabay',
    kind: 'media',
  },
];

function extractDomain(url: string): string | null {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname;
  } catch {
    return null;
  }
}

function generateContentHash(title: string, link: string): string {
  const content = `${title}|${link}`;
  let hash = 0;
  for (let i = 0; i < content.length; i++) {
    const char = content.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36);
}

export async function GET(request: NextRequest) {
  const authError = verifyCronAuth(request);
  if (authError) return authError;

  console.log('[CRON] Starting ingest-news...');

  let totalImported = 0;
  let totalSkipped = 0;
  let totalErrors = 0;

  for (const feed of RSS_FEEDS) {
    try {
      console.log(`[CRON] Fetching RSS feed: ${feed.name}`);
      
      const rssFeed = await parser.parseURL(feed.url);

      if (!rssFeed.items || rssFeed.items.length === 0) {
        console.warn(`[CRON] No items in feed: ${feed.name}`);
        continue;
      }

      console.log(`[CRON] Processing ${rssFeed.items.length} items from ${feed.name}...`);

      for (const item of rssFeed.items) {
        try {
          if (!item.link || !item.title) {
            totalSkipped++;
            continue;
          }

          const domain = extractDomain(item.link);
          const contentHash = generateContentHash(item.title, item.link);
          const publishedAt = item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString();

          const { data: existing } = await supabaseServer
            .from('sources')
            .select('id')
            .eq('url', item.link)
            .single();

          if (existing) {
            totalSkipped++;
            continue;
          }

          const { data: duplicateHash } = await supabaseServer
            .from('sources')
            .select('id')
            .eq('content_hash', contentHash)
            .single();

          if (duplicateHash) {
            totalSkipped++;
            continue;
          }

          const { error } = await supabaseServer
            .from('sources')
            .insert({
              url: item.link,
              domain,
              title: item.title,
              publisher: feed.publisher,
              kind: feed.kind,
              published_at: publishedAt,
              content_hash: contentHash,
              license_note: null,
            });

          if (error) {
            if (error.code === '23505') {
              totalSkipped++;
            } else {
              console.error('[CRON] Error inserting source:', error);
              totalErrors++;
            }
          } else {
            totalImported++;
          }
        } catch (error) {
          console.error('[CRON] Error processing RSS item:', error);
          totalErrors++;
        }
      }
    } catch (error) {
      console.error(`[CRON] Error fetching feed ${feed.name}:`, error);
      totalErrors++;
    }
  }

  console.log(`[CRON] News ingested: ${totalImported}, skipped: ${totalSkipped}, errors: ${totalErrors}`);

  return NextResponse.json({
    success: true,
    stats: {
      imported: totalImported,
      skipped: totalSkipped,
      errors: totalErrors,
    },
    feeds: RSS_FEEDS.map(f => f.name),
  });
}