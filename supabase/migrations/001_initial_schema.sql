-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

CREATE TABLE regions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  bps_code TEXT,
  level TEXT NOT NULL CHECK (level IN ('province', 'kabupaten', 'kota')),
  parent_id TEXT REFERENCES regions(id),
  centroid_lat NUMERIC(10, 6),
  centroid_lng NUMERIC(11, 6),
  bbox JSONB,
  population INTEGER,
  is_mvp BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_regions_parent ON regions(parent_id);
CREATE INDEX idx_regions_level ON regions(level);
CREATE INDEX idx_regions_mvp ON regions(is_mvp) WHERE is_mvp = TRUE;

CREATE TABLE sources (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  url TEXT UNIQUE NOT NULL,
  domain TEXT,
  title TEXT,
  publisher TEXT,
  kind TEXT NOT NULL CHECK (kind IN ('official', 'media', 'factcheck', 'ugc', 'social')),
  published_at TIMESTAMPTZ,
  fetched_at TIMESTAMPTZ DEFAULT NOW(),
  content_hash TEXT,
  license_note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_sources_domain ON sources(domain);
CREATE INDEX idx_sources_kind ON sources(kind);
CREATE INDEX idx_sources_published ON sources(published_at DESC);

CREATE TABLE indicators (
  id TEXT PRIMARY KEY,
  aspect TEXT NOT NULL CHECK (aspect IN ('udara', 'hutan_gambut', 'air_laut', 'satwa', 'sosial', 'ekonomi')),
  name TEXT NOT NULL,
  unit TEXT,
  higher_is_worse BOOLEAN DEFAULT TRUE,
  critical_value NUMERIC,
  source_id UUID REFERENCES sources(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_indicators_aspect ON indicators(aspect);

CREATE TABLE observations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  indicator_id TEXT NOT NULL REFERENCES indicators(id),
  region_id TEXT NOT NULL REFERENCES regions(id),
  value NUMERIC NOT NULL,
  observed_at TIMESTAMPTZ NOT NULL,
  source_id UUID REFERENCES sources(id),
  method TEXT CHECK (method IN ('api', 'manual', 'agent')),
  entry_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_observations_indicator ON observations(indicator_id);
CREATE INDEX idx_observations_region ON observations(region_id);
CREATE INDEX idx_observations_time ON observations(observed_at DESC);
CREATE INDEX idx_observations_entry ON observations(entry_id) WHERE entry_id IS NOT NULL;

CREATE TABLE hotspots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  region_id TEXT NOT NULL REFERENCES regions(id),
  lat NUMERIC(10, 6) NOT NULL,
  lng NUMERIC(11, 6) NOT NULL,
  acq_time TIMESTAMPTZ NOT NULL,
  satellite TEXT,
  confidence TEXT,
  frp NUMERIC,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_hotspots_region ON hotspots(region_id);
CREATE INDEX idx_hotspots_time ON hotspots(acq_time DESC);
CREATE INDEX idx_hotspots_coords ON hotspots(lat, lng);

CREATE TABLE agent_runs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trigger TEXT NOT NULL CHECK (trigger IN ('manual', 'cron')),
  task TEXT NOT NULL,
  region_id TEXT REFERENCES regions(id),
  aspects TEXT[],
  plan JSONB,
  status TEXT NOT NULL DEFAULT 'planning' CHECK (status IN ('planning', 'running', 'waiting_approval', 'done', 'failed')),
  step_count INTEGER DEFAULT 0,
  tokens_in INTEGER DEFAULT 0,
  tokens_out INTEGER DEFAULT 0,
  error TEXT,
  started_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_agent_runs_status ON agent_runs(status);
CREATE INDEX idx_agent_runs_region ON agent_runs(region_id);
CREATE INDEX idx_agent_runs_time ON agent_runs(created_at DESC);

CREATE TABLE agent_steps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  run_id UUID NOT NULL REFERENCES agent_runs(id) ON DELETE CASCADE,
  idx INTEGER NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('plan', 'tool_call', 'tool_result', 'summary')),
  tool TEXT,
  args JSONB,
  result JSONB,
  duration_ms INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_agent_steps_run ON agent_steps(run_id, idx);
CREATE INDEX idx_agent_steps_kind ON agent_steps(kind);

CREATE TABLE entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  aspect TEXT NOT NULL CHECK (aspect IN ('udara', 'hutan_gambut', 'air_laut', 'satwa', 'sosial', 'ekonomi')),
  region_id TEXT NOT NULL REFERENCES regions(id),
  event_time TIMESTAMPTZ NOT NULL,
  severity SMALLINT CHECK (severity BETWEEN 1 AND 5),
  credibility CHAR(1) NOT NULL CHECK (credibility IN ('A', 'B', 'C', 'D')),
  confidence NUMERIC CHECK (confidence BETWEEN 0 AND 1),
  reasoning TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'needs_edit')),
  is_sensitive BOOLEAN DEFAULT FALSE,
  run_id UUID REFERENCES agent_runs(id),
  approved_by UUID REFERENCES auth.users(id),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_entries_region ON entries(region_id);
CREATE INDEX idx_entries_aspect ON entries(aspect);
CREATE INDEX idx_entries_status ON entries(status);
CREATE INDEX idx_entries_credibility ON entries(credibility);
CREATE INDEX idx_entries_event_time ON entries(event_time DESC);
CREATE INDEX idx_entries_approved ON entries(status, approved_at DESC) WHERE status = 'approved';

CREATE TABLE entry_sources (
  entry_id UUID NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  source_id UUID NOT NULL REFERENCES sources(id),
  role TEXT NOT NULL CHECK (role IN ('confirms', 'disputes', 'supports')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (entry_id, source_id)
);

CREATE INDEX idx_entry_sources_entry ON entry_sources(entry_id);
CREATE INDEX idx_entry_sources_source ON entry_sources(source_id);

CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  role TEXT NOT NULL DEFAULT 'pembaca' CHECK (role IN ('tamu', 'pembaca', 'editor', 'moderator', 'pemeriksa', 'admin')),
  locale TEXT DEFAULT 'id',
  prefs JSONB DEFAULT '{}',
  followed_regions TEXT[] DEFAULT '{}',
  contribution_score INTEGER DEFAULT 0,
  badges TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_contribution_score ON profiles(contribution_score DESC);

CREATE TABLE approvals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  kind TEXT NOT NULL CHECK (kind IN ('entry', 'report', 'ledger', 'weight', 'citizen_report')),
  target_id UUID NOT NULL,
  requested_by_run UUID REFERENCES agent_runs(id),
  decided_by UUID REFERENCES auth.users(id),
  decision TEXT CHECK (decision IN ('approve', 'reject', 'edit')),
  reason TEXT,
  diff JSONB,
  decided_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_approvals_kind ON approvals(kind);
CREATE INDEX idx_approvals_target ON approvals(target_id);
CREATE INDEX idx_approvals_pending ON approvals(decided_at) WHERE decided_at IS NULL;

CREATE TABLE audit_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_id UUID,
  actor_kind TEXT NOT NULL CHECK (actor_kind IN ('user', 'agent', 'cron')),
  action TEXT NOT NULL,
  target TEXT,
  detail JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_audit_log_actor ON audit_log(actor_id);
CREATE INDEX idx_audit_log_action ON audit_log(action);
CREATE INDEX idx_audit_log_time ON audit_log(created_at DESC);

CREATE TABLE citizen_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id),
  region_id TEXT NOT NULL REFERENCES regions(id),
  lat_round NUMERIC(4, 2),
  lng_round NUMERIC(5, 2),
  text TEXT NOT NULL,
  photo_path TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_citizen_reports_region ON citizen_reports(region_id);
CREATE INDEX idx_citizen_reports_status ON citizen_reports(status);
CREATE INDEX idx_citizen_reports_user ON citizen_reports(user_id);

CREATE TABLE weights (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  region_id TEXT NOT NULL REFERENCES regions(id),
  aspect TEXT NOT NULL CHECK (aspect IN ('udara', 'hutan_gambut', 'air_laut', 'satwa', 'sosial', 'ekonomi')),
  weight NUMERIC NOT NULL CHECK (weight >= 0 AND weight <= 1),
  set_by UUID REFERENCES auth.users(id),
  valid_from TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(region_id, aspect, valid_from)
);

CREATE INDEX idx_weights_region ON weights(region_id);
CREATE INDEX idx_weights_valid ON weights(valid_from DESC);

CREATE TABLE index_snapshots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  region_id TEXT NOT NULL REFERENCES regions(id),
  aspect TEXT CHECK (aspect IN ('udara', 'hutan_gambut', 'air_laut', 'satwa', 'sosial', 'ekonomi')),
  value NUMERIC CHECK (value >= 0 AND value <= 100),
  components JSONB DEFAULT '{}',
  weights JSONB DEFAULT '{}',
  coverage NUMERIC CHECK (coverage >= 0 AND coverage <= 1),
  computed_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_index_snapshots_region ON index_snapshots(region_id);
CREATE INDEX idx_index_snapshots_aspect ON index_snapshots(aspect);
CREATE INDEX idx_index_snapshots_time ON index_snapshots(computed_at DESC);
CREATE UNIQUE INDEX idx_index_snapshots_latest ON index_snapshots(region_id, aspect, computed_at DESC);

CREATE TABLE chat_threads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id),
  locale TEXT DEFAULT 'id',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_chat_threads_user ON chat_threads(user_id);

-- Chat messages
CREATE TABLE chat_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  thread_id UUID NOT NULL REFERENCES chat_threads(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  citations JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_chat_messages_thread ON chat_messages(thread_id, created_at);

CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  run_id UUID REFERENCES agent_runs(id),
  recipient TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'approved', 'sent', 'failed')),
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_reports_status ON reports(status);
CREATE INDEX idx_reports_run ON reports(run_id);

CREATE OR REPLACE FUNCTION update_contribution_score()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'approved' AND (OLD.status IS NULL OR OLD.status != 'approved') THEN
    UPDATE profiles
    SET contribution_score = contribution_score + 20
    WHERE id = (
      SELECT started_by FROM agent_runs WHERE id = NEW.run_id
    ) AND EXISTS (SELECT 1 FROM agent_runs WHERE id = NEW.run_id AND started_by IS NOT NULL);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_contribution_score
  AFTER UPDATE OF status ON entries
  FOR EACH ROW
  EXECUTE FUNCTION update_contribution_score();

ALTER TABLE regions ENABLE ROW LEVEL SECURITY;
ALTER TABLE sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE indicators ENABLE ROW LEVEL SECURITY;
ALTER TABLE observations ENABLE ROW LEVEL SECURITY;
ALTER TABLE hotspots ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE entry_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE citizen_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE weights ENABLE ROW LEVEL SECURITY;
ALTER TABLE index_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read regions" ON regions FOR SELECT USING (true);
CREATE POLICY "Public can read indicators" ON indicators FOR SELECT USING (true);
CREATE POLICY "Public can read approved entries" ON entries FOR SELECT USING (status = 'approved' AND is_sensitive = FALSE);
CREATE POLICY "Public can read entry sources for approved entries" ON entry_sources FOR SELECT USING (
  EXISTS (SELECT 1 FROM entries WHERE entries.id = entry_sources.entry_id AND entries.status = 'approved')
);
CREATE POLICY "Public can read sources" ON sources FOR SELECT USING (true);
CREATE POLICY "Public can read index snapshots" ON index_snapshots FOR SELECT USING (true);
CREATE POLICY "Public can read weights" ON weights FOR SELECT USING (true);
CREATE POLICY "Public can read audit log" ON audit_log FOR SELECT USING (true);

CREATE POLICY "Users can read own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can create chat threads" ON chat_threads FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);
CREATE POLICY "Users can read own chat threads" ON chat_threads FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL);
CREATE POLICY "Users can read messages in own threads" ON chat_messages FOR SELECT USING (
  EXISTS (SELECT 1 FROM chat_threads WHERE chat_threads.id = chat_messages.thread_id AND (chat_threads.user_id = auth.uid() OR chat_threads.user_id IS NULL))
);
CREATE POLICY "Users can create messages in own threads" ON chat_messages FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM chat_threads WHERE chat_threads.id = thread_id AND (chat_threads.user_id = auth.uid() OR chat_threads.user_id IS NULL))
);

CREATE POLICY "Users can create citizen reports" ON citizen_reports FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can read own citizen reports" ON citizen_reports FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Contributors can read all entries" ON entries FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role IN ('editor', 'moderator', 'pemeriksa', 'admin'))
);

CREATE POLICY "Contributors can read agent runs" ON agent_runs FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role IN ('editor', 'moderator', 'pemeriksa', 'admin'))
);

CREATE POLICY "Contributors can read agent steps" ON agent_steps FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role IN ('editor', 'moderator', 'pemeriksa', 'admin'))
);

CREATE POLICY "Moderators can read approvals" ON approvals FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role IN ('moderator', 'pemeriksa', 'admin'))
);

CREATE POLICY "Moderators can decide approvals" ON approvals FOR UPDATE USING (
  EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role IN ('moderator', 'admin'))
);

CREATE POLICY "Moderators can update entry status" ON entries FOR UPDATE USING (
  EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role IN ('moderator', 'admin'))
);

CREATE POLICY "Moderators can read all citizen reports" ON citizen_reports FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role IN ('moderator', 'admin'))
);

CREATE POLICY "Moderators can update citizen report status" ON citizen_reports FOR UPDATE USING (
  EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role IN ('moderator', 'admin'))
);

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_agent_runs_updated_at BEFORE UPDATE ON agent_runs FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_entries_updated_at BEFORE UPDATE ON entries FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_chat_threads_updated_at BEFORE UPDATE ON chat_threads FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, role)
  VALUES (NEW.id, NEW.email, 'pembaca');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
