# 데이터베이스 스키마

## 개요

검증 서비스를 위한 PostgreSQL 데이터베이스 스키마입니다. Supabase를 사용하며, CEM과 같은 데이터베이스를 공유합니다.

**접두사:** 모든 테이블, 함수, 뷰는 `verify_` 접두사를 사용합니다.

## 실행 순서

1. **`schema-shared-db.sql`** - 테이블, 기본 함수, 트리거, 뷰 생성
2. **`functions-shared-db.sql`** - 추가 함수 및 트리거 (검증 이력, 만료 알림)
3. **`views-shared-db.sql`** - 추가 뷰 (통계, 사용자별 요약)

## 테이블 구조

### 1. `verify_verification_jobs`
검증 작업을 저장하는 메인 테이블입니다.

**주요 컬럼:**
- `id`: UUID (Primary Key)
- `document_type`: 문서 유형 ('KOSHA', 'RIMS', 'DRIVER_LICENSE' 등)
- `document_id`: 문서 고유 식별자
- `user_id`: 사용자 ID (CEM의 users 테이블과 연동 가능)
- `qr_data`: QR 코드 데이터 (JSONB)
- `extracted_data`: OCR로 추출한 데이터 (JSONB)
- `verification_status`: 검증 상태 ('pending', 'verified', 'failed', 'expired')
- `verification_result`: 최종 검증 결과 (JSONB)
- `re_verify_interval_days`: 재검증 주기 (일)
- `last_verified_at`: 마지막 검증 시간
- `next_verify_at`: 다음 검증 예정일 (자동 계산)
- `expires_at`: 문서 만료일

### 2. `verify_verification_history`
모든 검증 기록을 저장하는 테이블입니다.

**주요 컬럼:**
- `id`: UUID (Primary Key)
- `job_id`: verify_verification_jobs 참조
- `verification_type`: 검증 유형 ('initial', 'scheduled', 'manual')
- `verification_status`: 검증 상태
- `verification_result`: 상세 검증 결과 (JSONB)
- `qr_data`, `extracted_data`, `original_data`: 검증 시점의 데이터 스냅샷
- `error_message`, `error_code`: 오류 정보
- `verified_at`: 검증 시간

### 3. `verify_verification_alerts`
알림을 저장하는 테이블입니다.

**주요 컬럼:**
- `id`: UUID (Primary Key)
- `job_id`: verify_verification_jobs 참조
- `alert_type`: 알림 유형 ('expiring_soon', 'expired', 'verification_failed', 're_verification_due')
- `alert_level`: 알림 레벨 ('info', 'warning', 'error')
- `alert_message`: 알림 메시지
- `status`: 알림 상태 ('pending', 'sent', 'acknowledged', 'resolved')
- `recipient_email`: 수신자 이메일
- `recipient_user_id`: 수신자 사용자 ID

## 뷰 (Views)

### `verify_pending_reverifications`
재검증이 필요한 작업 목록을 조회합니다.

### `verify_expiring_documents`
만료 예정 문서 목록 (30일 이내)을 조회합니다.

### `verify_verification_stats`
검증 통계를 조회합니다.

### `verify_user_verification_summary`
사용자별 검증 요약을 조회합니다.

## 설치 방법

### Supabase SQL Editor에서 실행

1. Supabase 대시보드 접속 (CEM과 같은 프로젝트)
2. SQL Editor 열기
3. 다음 순서로 실행:
   - `schema-shared-db.sql`
   - `functions-shared-db.sql`
   - `views-shared-db.sql`

## 사용 예시

### 검증 작업 생성

```sql
INSERT INTO verify_verification_jobs (
    document_type,
    document_id,
    user_id,
    qr_data,
    extracted_data,
    verification_status,
    verification_result,
    re_verify_interval_days,
    last_verified_at
) VALUES (
    'KOSHA',
    'KOSHA-12345',
    'user-uuid-here',
    '{"q": "...", "ptSignature": "..."}'::jsonb,
    '{"name": "홍길동", "birthDate": "1988.12.14"}'::jsonb,
    'verified',
    '{"isValid": true, "matchedFields": {...}}'::jsonb,
    30,
    NOW()
);
```

### 재검증이 필요한 작업 조회

```sql
SELECT * FROM verify_pending_reverifications;
```

### 만료 예정 문서 조회

```sql
SELECT * FROM verify_expiring_documents;
```

### 검증 이력 조회

```sql
SELECT 
    vh.*,
    vj.document_type,
    vj.document_id
FROM verify_verification_history vh
JOIN verify_verification_jobs vj ON vh.job_id = vj.id
WHERE vj.user_id = 'user-uuid-here'
ORDER BY vh.verified_at DESC;
```

## 자동 기능

### 트리거

1. **업데이트 시간 자동 갱신**: `verify_verification_jobs` 테이블의 `updated_at` 자동 갱신
2. **다음 검증일 자동 계산**: `last_verified_at` 업데이트 시 `next_verify_at` 자동 계산
3. **검증 이력 자동 생성**: 검증 결과 저장 시 이력 자동 생성
4. **만료 알림 자동 생성**: 만료일 설정 시 알림 자동 생성

## 주의사항

- 모든 테이블은 UUID를 Primary Key로 사용합니다.
- `verify_verification_jobs` 테이블의 `(document_type, document_id)` 조합은 유일해야 합니다.
- 외래 키 제약 조건으로 데이터 무결성을 보장합니다.
- 인덱스를 활용하여 조회 성능을 최적화했습니다.
- CEM과 같은 DB를 사용하므로 `verify_` 접두사로 충돌을 방지합니다.

## 관련 문서

- [데이터베이스 전략](./DATABASE_STRATEGY.md)
- [설치 가이드](./INSTALL_GUIDE.md)
