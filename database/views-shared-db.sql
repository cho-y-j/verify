-- ============================================================
-- 데이터베이스 뷰 (Views) - CEM과 같은 DB 사용 시
-- 접두사: verify_
-- ============================================================

-- 검증 통계 뷰
CREATE OR REPLACE VIEW verify_verification_stats AS
SELECT 
    document_type,
    verification_status,
    COUNT(*) AS count,
    COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days') AS count_last_30_days,
    AVG(EXTRACT(EPOCH FROM (updated_at - created_at))) AS avg_verification_duration_seconds
FROM verify_verification_jobs
GROUP BY document_type, verification_status;

-- 사용자별 검증 요약
CREATE OR REPLACE VIEW verify_user_verification_summary AS
SELECT 
    user_id,
    COUNT(*) AS total_documents,
    COUNT(*) FILTER (WHERE verification_status = 'verified') AS verified_count,
    COUNT(*) FILTER (WHERE verification_status = 'failed') AS failed_count,
    COUNT(*) FILTER (WHERE verification_status = 'expired') AS expired_count,
    COUNT(*) FILTER (WHERE next_verify_at <= NOW()) AS pending_reverification_count,
    COUNT(*) FILTER (WHERE expires_at <= NOW() + INTERVAL '30 days' AND expires_at > NOW()) AS expiring_soon_count
FROM verify_verification_jobs
WHERE user_id IS NOT NULL
GROUP BY user_id;




