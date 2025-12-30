-- ============================================================
-- 데이터베이스 함수 및 트리거 (CEM과 같은 DB 사용 시)
-- 접두사: verify_
-- ============================================================

-- 검증 이력 자동 생성 함수
CREATE OR REPLACE FUNCTION verify_create_verification_history()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO verify_verification_history (
        job_id,
        verification_type,
        verification_status,
        verification_result,
        qr_data,
        extracted_data,
        original_data,
        verified_at
    ) VALUES (
        NEW.id,
        CASE 
            WHEN OLD.id IS NULL THEN 'initial'
            WHEN NEW.next_verify_at <= NOW() THEN 'scheduled'
            ELSE 'manual'
        END,
        NEW.verification_status,
        NEW.verification_result,
        NEW.qr_data,
        NEW.extracted_data,
        NEW.verification_result->'originalData',
        NOW()
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 트리거: 검증 이력 자동 생성
DROP TRIGGER IF EXISTS verify_create_verification_history_trigger ON verify_verification_jobs;
CREATE TRIGGER verify_create_verification_history_trigger
    AFTER INSERT OR UPDATE OF verification_status, verification_result ON verify_verification_jobs
    FOR EACH ROW
    WHEN (NEW.verification_result IS NOT NULL)
    EXECUTE FUNCTION verify_create_verification_history();

-- 만료 알림 생성 함수
CREATE OR REPLACE FUNCTION verify_create_expiry_alert()
RETURNS TRIGGER AS $$
BEGIN
    -- 만료일이 30일 이내인 경우 알림 생성
    IF NEW.expires_at IS NOT NULL 
       AND NEW.expires_at <= NOW() + INTERVAL '30 days'
       AND NEW.expires_at > NOW() THEN
        INSERT INTO verify_verification_alerts (
            job_id,
            alert_type,
            alert_level,
            alert_message,
            recipient_user_id
        ) VALUES (
            NEW.id,
            'expiring_soon',
            'warning',
            format('문서 %s가 %s일에 만료됩니다.', NEW.document_id, NEW.expires_at),
            NEW.user_id
        );
    END IF;
    
    -- 만료된 경우 알림 생성
    IF NEW.expires_at IS NOT NULL AND NEW.expires_at <= NOW() THEN
        UPDATE verify_verification_jobs 
        SET verification_status = 'expired'
        WHERE id = NEW.id;
        
        INSERT INTO verify_verification_alerts (
            job_id,
            alert_type,
            alert_level,
            alert_message,
            recipient_user_id
        ) VALUES (
            NEW.id,
            'expired',
            'error',
            format('문서 %s가 만료되었습니다.', NEW.document_id),
            NEW.user_id
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 트리거: 만료 알림 자동 생성
DROP TRIGGER IF EXISTS verify_create_expiry_alert_trigger ON verify_verification_jobs;
CREATE TRIGGER verify_create_expiry_alert_trigger
    AFTER INSERT OR UPDATE OF expires_at ON verify_verification_jobs
    FOR EACH ROW
    WHEN (NEW.expires_at IS NOT NULL)
    EXECUTE FUNCTION verify_create_expiry_alert();




