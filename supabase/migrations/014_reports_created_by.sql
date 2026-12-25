-- 014 · Tambah created_by ke reports untuk empat mata & audit log atomic.

ALTER TABLE reports ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id);

CREATE INDEX IF NOT EXISTS reports_created_by_idx ON reports(created_by);

CREATE OR REPLACE FUNCTION ankara_approve_report(
  p_approval_id UUID,
  p_actor_id UUID,
  p_decision TEXT,
  p_reason TEXT
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_approval approvals%ROWTYPE;
  v_report reports%ROWTYPE;
  v_result JSONB;
BEGIN
  IF p_decision NOT IN ('approve', 'reject') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Invalid decision');
  END IF;

  SELECT * INTO v_approval FROM approvals
  WHERE id = p_approval_id AND kind = 'report' AND decision IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Approval not found or already decided');
  END IF;

  SELECT * INTO v_report FROM reports WHERE id = v_approval.target_id FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Report not found');
  END IF;

  IF v_report.created_by = p_actor_id THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Four-eyes rule: creator cannot approve own report');
  END IF;

  UPDATE approvals SET
    decided_by = p_actor_id,
    decision = p_decision,
    reason = p_reason,
    decided_at = NOW()
  WHERE id = p_approval_id;

  IF p_decision = 'approve' THEN
    UPDATE reports SET status = 'approved' WHERE id = v_approval.target_id;
    
    INSERT INTO audit_log (actor_id, actor_kind, action, target, detail)
    VALUES (p_actor_id, 'user', 'report_approved', 'reports:' || v_approval.target_id::text,
            jsonb_build_object('decision', p_decision, 'reason', p_reason));
    
    v_result := jsonb_build_object('ok', true, 'status', 'approved', 'message', 'Report approved');
  ELSE
    UPDATE reports SET status = 'failed' WHERE id = v_approval.target_id;
    
    INSERT INTO audit_log (actor_id, actor_kind, action, target, detail)
    VALUES (p_actor_id, 'user', 'report_rejected', 'reports:' || v_approval.target_id::text,
            jsonb_build_object('decision', p_decision, 'reason', p_reason));
    
    v_result := jsonb_build_object('ok', true, 'status', 'rejected', 'message', 'Report rejected');
  END IF;

  RETURN v_result;
END;
$$;

-- SECURITY DEFINER dengan p_actor_id dari pemanggil: hanya server (service_role) yang boleh memanggil.
REVOKE ALL ON FUNCTION ankara_approve_report(UUID, UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION ankara_approve_report(UUID, UUID, TEXT, TEXT) TO service_role;