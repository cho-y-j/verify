-- ============================================================
-- 검증 서비스 데이터베이스 스키마 (CEM과 같은 DB 사용 시)
-- PostgreSQL (Supabase)
-- 
-- CEM과 같은 Supabase 프로젝트를 사용하되, 테이블 이름에 접두사 추가
-- ============================================================

-- 검증 작업 테이블 (접두사: verify_)
CREATE TABLE IF NOT EXISTS verify_verification_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_type VARCHAR(50) NOT NULL,
    document_id VARCHAR(255) NOT NULL,
    user_id UUID, -- CEM의 users 테이블과 연동 가능
    
    -- 검증에 필요한 데이터
    qr_data JSONB,
    extracted_data JSONB,
    
    -- 검증 결과
    verification_status VARCHAR(20) DEFAULT 'pending',
    verification_result JSONB,
    
    -- 재검증 설정
    re_verify_interval_days INTEGER DEFAULT 30,
    last_verified_at TIMESTAMP WITH TIME ZONE,
    next_verify_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE,
    
    -- 메타데이터
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- 인덱스
    CONSTRAINT unique_verify_document UNIQUE(document_type, document_id)
);

-- 검증 이력 테이블
CREATE TABLE IF NOT EXISTS verify_verification_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID REFERENCES verify_verification_jobs(id) ON DELETE CASCADE,
    
    verification_type VARCHAR(20) NOT NULL,
    verification_status VARCHAR(20) NOT NULL,
    verification_result JSONB NOT NULL,
    
    qr_data JSONB,
    extracted_data JSONB,
    original_data JSONB,
    
    error_message TEXT,
    error_code VARCHAR(50),
    
    verified_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    verified_by UUID,
    ip_address VARCHAR(45),
    user_agent TEXT
);

-- 알림 테이블
CREATE TABLE IF NOT EXISTS verify_verification_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID REFERENCES verify_verification_jobs(id) ON DELETE CASCADE,
    
    alert_type VARCHAR(50) NOT NULL,
    alert_level VARCHAR(20) DEFAULT 'info',
    alert_message TEXT NOT NULL,
    
    status VARCHAR(20) DEFAULT 'pending',
    sent_at TIMESTAMP WITH TIME ZONE,
    acknowledged_at TIMESTAMP WITH TIME ZONE,
    
    recipient_email VARCHAR(255),
    recipient_user_id UUID,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    resolved_at TIMESTAMP WITH TIME ZONE
);

-- 인덱스 생성
CREATE INDEX IF NOT EXISTS idx_verify_jobs_user_id ON verify_verification_jobs(user_id);
CREATE INDEX IF NOT EXISTS idx_verify_jobs_document_type ON verify_verification_jobs(document_type);
CREATE INDEX IF NOT EXISTS idx_verify_jobs_status ON verify_verification_jobs(verification_status);
CREATE INDEX IF NOT EXISTS idx_verify_jobs_next_verify ON verify_verification_jobs(next_verify_at) WHERE next_verify_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_verify_jobs_expires_at ON verify_verification_jobs(expires_at) WHERE expires_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_verify_history_job_id ON verify_verification_history(job_id);
CREATE INDEX IF NOT EXISTS idx_verify_history_verified_at ON verify_verification_history(verified_at);
CREATE INDEX IF NOT EXISTS idx_verify_history_status ON verify_verification_history(verification_status);

CREATE INDEX IF NOT EXISTS idx_verify_alerts_job_id ON verify_verification_alerts(job_id);
CREATE INDEX IF NOT EXISTS idx_verify_alerts_status ON verify_verification_alerts(status);
CREATE INDEX IF NOT EXISTS idx_verify_alerts_type ON verify_verification_alerts(alert_type);
CREATE INDEX IF NOT EXISTS idx_verify_alerts_created_at ON verify_verification_alerts(created_at);

-- 업데이트 시간 자동 갱신 함수
CREATE OR REPLACE FUNCTION verify_update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 트리거 생성
CREATE TRIGGER verify_update_jobs_updated_at
    BEFORE UPDATE ON verify_verification_jobs
    FOR EACH ROW
    EXECUTE FUNCTION verify_update_updated_at_column();

-- 다음 검증일 자동 계산 함수
CREATE OR REPLACE FUNCTION verify_calculate_next_verify_date()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.last_verified_at IS NOT NULL AND NEW.re_verify_interval_days IS NOT NULL THEN
        NEW.next_verify_at = NEW.last_verified_at + (NEW.re_verify_interval_days || ' days')::INTERVAL;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 트리거 생성
CREATE TRIGGER verify_calculate_next_verify_date_trigger
    BEFORE INSERT OR UPDATE ON verify_verification_jobs
    FOR EACH ROW
    WHEN (NEW.last_verified_at IS NOT NULL)
    EXECUTE FUNCTION verify_calculate_next_verify_date();

-- 뷰: 재검증이 필요한 작업 목록
CREATE OR REPLACE VIEW verify_pending_reverifications AS
SELECT 
    id,
    document_type,
    document_id,
    user_id,
    verification_status,
    last_verified_at,
    next_verify_at,
    re_verify_interval_days,
    NOW() - next_verify_at AS overdue_duration
FROM verify_verification_jobs
WHERE next_verify_at IS NOT NULL
  AND next_verify_at <= NOW()
  AND verification_status != 'expired';

-- 뷰: 만료 예정 문서 목록 (30일 이내)
CREATE OR REPLACE VIEW verify_expiring_documents AS
SELECT 
    id,
    document_type,
    document_id,
    user_id,
    verification_status,
    expires_at,
    expires_at - NOW() AS days_until_expiry
FROM verify_verification_jobs
WHERE expires_at IS NOT NULL
  AND expires_at > NOW()
  AND expires_at <= NOW() + INTERVAL '30 days'
  AND verification_status != 'expired';




