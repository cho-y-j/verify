# 데이터베이스 설치 가이드 (같은 DB 사용)

## 실행 순서

Supabase SQL Editor에서 **아래 순서대로** 실행하세요.

### 1단계: 테이블 생성

`database/schema-shared-db.sql` 파일의 전체 내용을 복사하여 실행합니다.

**실행 파일:** `schema-shared-db.sql`

이 파일은 다음을 생성합니다:
- `verify_verification_jobs` 테이블
- `verify_verification_history` 테이블
- `verify_verification_alerts` 테이블
- 모든 인덱스
- 기본 트리거 (업데이트 시간, 다음 검증일 계산)

### 2단계: 함수 및 트리거 추가

`database/functions.sql` 파일을 실행하되, **함수 이름에 `verify_` 접두사를 추가**해야 합니다.

**주의:** `functions.sql` 파일의 함수 이름을 수정해야 합니다:
- `update_updated_at_column()` → `verify_update_updated_at_column()`
- `calculate_next_verify_date()` → `verify_calculate_next_verify_date()`
- `create_verification_history()` → `verify_create_verification_history()`
- `create_expiry_alert()` → `verify_create_expiry_alert()`

또는 아래 수정된 SQL을 직접 실행하세요.

### 3단계: 뷰 생성

`database/views.sql` 파일을 실행하되, **뷰 이름에 `verify_` 접두사를 추가**해야 합니다.

또는 아래 수정된 SQL을 직접 실행하세요.

## 전체 SQL (한 번에 실행 가능)

아래 SQL을 **순서대로** 실행하세요:

---

## 1단계: 테이블 생성

```sql
-- 검증 작업 테이블
CREATE TABLE IF NOT EXISTS verify_verification_jobs (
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
```

---

## 2단계: 함수 및 트리거

```sql
-- 업데이트 시간 자동 갱신 함수
CREATE OR REPLACE FUNCTION verify_update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 트리거: verification_jobs 업데이트 시간 자동 갱신
DROP TRIGGER IF EXISTS verify_update_jobs_updated_at ON verify_verification_jobs;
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

-- 트리거: 다음 검증일 자동 계산
DROP TRIGGER IF EXISTS verify_calculate_next_verify_date_trigger ON verify_verification_jobs;
CREATE TRIGGER verify_calculate_next_verify_date_trigger
    BEFORE INSERT OR UPDATE ON verify_verification_jobs
    FOR EACH ROW
    WHEN (NEW.last_verified_at IS NOT NULL)
    EXECUTE FUNCTION verify_calculate_next_verify_date();
```

---

## 3단계: 뷰 생성

```sql
-- 재검증이 필요한 작업 목록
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

-- 만료 예정 문서 목록 (30일 이내)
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
```

---

## 실행 확인

모든 SQL 실행 후 다음 쿼리로 확인하세요:

```sql
-- 테이블 확인
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name LIKE 'verify_%'
ORDER BY table_name;

-- 함수 확인
SELECT routine_name 
FROM information_schema.routines 
WHERE routine_schema = 'public' 
  AND routine_name LIKE 'verify_%'
ORDER BY routine_name;

-- 뷰 확인
SELECT table_name 
FROM information_schema.views 
WHERE table_schema = 'public' 
  AND table_name LIKE 'verify_%'
ORDER BY table_name;
```

## 예상 결과

### 테이블 (3개)
- `verify_verification_jobs`
- `verify_verification_history`
- `verify_verification_alerts`

### 함수 (2개)
- `verify_update_updated_at_column`
- `verify_calculate_next_verify_date`

### 뷰 (2개)
- `verify_pending_reverifications`
- `verify_expiring_documents`

## 문제 해결

### 오류: "relation already exists"
- `IF NOT EXISTS`를 사용했으므로 무시해도 됩니다.
- 또는 기존 테이블을 삭제 후 재실행:
  ```sql
  DROP TABLE IF EXISTS verify_verification_alerts CASCADE;
  DROP TABLE IF EXISTS verify_verification_history CASCADE;
  DROP TABLE IF EXISTS verify_verification_jobs CASCADE;
  ```

### 오류: "function already exists"
- `CREATE OR REPLACE FUNCTION`을 사용했으므로 무시해도 됩니다.

### 오류: "permission denied"
- Supabase Service Role Key를 사용하거나
- Supabase 대시보드에서 직접 실행하세요.




