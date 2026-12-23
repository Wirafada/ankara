CREATE UNIQUE INDEX IF NOT EXISTS observations_idempotency_idx 
  ON observations(indicator_id, region_id, observed_at);

CREATE UNIQUE INDEX IF NOT EXISTS hotspots_idempotency_idx 
  ON hotspots(region_id, acq_time, lat, lng);

DROP POLICY IF EXISTS "hotspots_read_public" ON hotspots;
CREATE POLICY "hotspots_read_public" ON hotspots
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "observations_read_public" ON observations;
CREATE POLICY "observations_read_public" ON observations
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "sources_read_public" ON sources;
CREATE POLICY "sources_read_public" ON sources
  FOR SELECT USING (true);