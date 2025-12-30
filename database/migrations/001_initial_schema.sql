-- Migration: 001_initial_schema.sql
-- Description: 초기 데이터베이스 스키마 생성
-- Created: 2025-01-XX

-- 검증 작업 테이블
CREATE TABLE IF NOT EXISTS verification_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_type VARCHAR(50) NOT NULL,
    document_id VARCHAR(255) NOT NULL,
    user_id UUID,
    qr_data JSONB,
    extracted_data JSONB,
    verification_status VARCHAR(20) DEFAULT 'pending',
    verification_result JSONB,
    re_verify_interval_days INTEGER DEFAULT 30,
    last_verified_at TIMESTAMP WITH TIME ZONE,
    next_verify_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT unique_document UNIQUE(document_type, document_id)
);

-- 검증 이력 테이블
CREATE TABLE IF NOT EXISTS verification_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID REFERENCES verification_jobs(id) ON DELETE CASCADE,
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
CREATE TABLE IF NOT EXISTS verification_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID REFERENCES verification_jobs(id) ON DELETE CASCADE,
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
CREATE INDEX IF NOT EXISTS idx_verification_jobs_user_id ON verification_jobs(user_id);
CREATE INDEX IF NOT EXISTS idx_verification_jobs_document_type ON verification_jobs(document_type);
CREATE INDEX IF NOT EXISTS idx_verification_jobs_status ON verification_jobs(verification_status);
CREATE INDEX IF NOT EXISTS idx_verification_jobs_next_verify ON verification_jobs(next_verify_at) WHERE next_verify_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_verification_jobs_expires_at ON verification_jobs(expires_at) WHERE expires_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_verification_history_job_id ON verification_history(job_id);
CREATE INDEX IF NOT EXISTS idx_verification_history_verified_at ON verification_history(verified_at);
CREATE INDEX IF NOT EXISTS idx_verification_history_status ON verification_history(verification_status);

CREATE INDEX IF NOT EXISTS idx_verification_alerts_job_id ON verification_alerts(job_id);
CREATE INDEX IF NOT EXISTS idx_verification_alerts_status ON verification_alerts(status);
CREATE INDEX IF NOT EXISTS idx_verification_alerts_type ON verification_alerts(alert_type);
CREATE INDEX IF NOT EXISTS idx_verification_alerts_created_at ON verification_alerts(created_at);




