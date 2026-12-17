export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type CredibilityLabel = 'A' | 'B' | 'C' | 'D';
export type EntryStatus = 'pending' | 'approved' | 'rejected' | 'needs_edit';
export type UserRole = 'user' | 'contributor' | 'moderator' | 'admin';
export type Aspect = 'udara' | 'hutan_gambut' | 'air_laut' | 'satwa' | 'sosial' | 'ekonomi';
export type SourceKind = 'official' | 'media' | 'factcheck' | 'ugc' | 'social';

export interface Region {
  id: string;
  name: string;
  bps_code: string | null;
  level: 'province' | 'kabupaten' | 'kota';
  parent_id: string | null;
  centroid_lat: number | null;
  centroid_lng: number | null;
  bbox: Json | null;
  population: number | null;
  is_mvp: boolean;
  created_at: string;
}

export interface Source {
  id: string;
  url: string;
  domain: string | null;
  title: string | null;
  publisher: string | null;
  kind: SourceKind;
  published_at: string | null;
  fetched_at: string;
  content_hash: string | null;
  license_note: string | null;
  created_at: string;
}

export interface Indicator {
  id: string;
  aspect: Aspect;
  name: string;
  unit: string | null;
  higher_is_worse: boolean;
  critical_value: number | null;
  source_id: string | null;
  created_at: string;
}

export interface Entry {
  id: string;
  title: string;
  summary: string;
  aspect: Aspect;
  region_id: string;
  event_time: string;
  severity: number | null;
  credibility: CredibilityLabel;
  confidence: number | null;
  reasoning: string;
  status: EntryStatus;
  is_sensitive: boolean;
  run_id: string | null;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  display_name: string | null;
  role: UserRole;
  locale: string;
  prefs: Json;
  followed_regions: string[];
  created_at: string;
  updated_at: string;
}

export interface AgentRun {
  id: string;
  trigger: 'manual' | 'cron';
  task: string;
  region_id: string | null;
  aspects: string[] | null;
  plan: Json | null;
  status: 'planning' | 'running' | 'waiting_approval' | 'done' | 'failed';
  step_count: number;
  tokens_in: number;
  tokens_out: number;
  error: string | null;
  started_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Approval {
  id: string;
  kind: 'entry' | 'report' | 'ledger' | 'weight' | 'citizen_report';
  target_id: string;
  requested_by_run: string | null;
  decided_by: string | null;
  decision: 'approve' | 'reject' | 'edit' | null;
  reason: string | null;
  diff: Json | null;
  decided_at: string | null;
  created_at: string;
}

export interface IndexSnapshot {
  id: string;
  region_id: string;
  aspect: Aspect | null;
  value: number | null;
  components: Json;
  weights: Json;
  coverage: number | null;
  computed_at: string;
  created_at: string;
}
