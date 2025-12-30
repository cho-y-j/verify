# 데이터베이스 전략 가이드

## 선택지 비교

### 옵션 1: CEM과 같은 DB 사용 (추천)

**장점:**
- ✅ 비용 절감 (Supabase 프로젝트 1개)
- ✅ CEM의 `users` 테이블과 직접 연동 가능 (외래 키)
- ✅ 트랜잭션으로 데이터 일관성 보장
- ✅ 관리 포인트 단일화

**단점:**
- ⚠️ 테이블 이름 충돌 방지를 위해 접두사 필요 (`verify_`)
- ⚠️ CEM과 검증 서비스가 같은 DB에 의존

**사용 파일:**
- `database/schema-shared-db.sql`

**테이블 이름:**
- `verify_verification_jobs`
- `verify_verification_history`
- `verify_verification_alerts`

### 옵션 2: 별도 DB 사용

**장점:**
- ✅ 완전한 독립성 (서비스 분리)
- ✅ 테이블 이름 충돌 걱정 없음
- ✅ CEM DB에 영향 없음
- ✅ 확장성 좋음 (별도 스케일링 가능)

**단점:**
- ❌ 비용 증가 (Supabase 프로젝트 2개)
- ❌ `user_id`를 문자열로 저장 (외래 키 불가)
- ❌ 트랜잭션 불가 (CEM과 검증 서비스 간)

**사용 파일:**
- `database/schema-separate-db.sql`

**테이블 이름:**
- `verification_jobs`
- `verification_history`
- `verification_alerts`

## 추천: 옵션 1 (같은 DB 사용)

### 이유

1. **비용 효율성**: Supabase 무료 플랜은 프로젝트당 제한이 있음
2. **데이터 일관성**: CEM의 사용자 정보와 직접 연동 가능
3. **관리 편의성**: 하나의 대시보드에서 모든 데이터 관리

### 주의사항

- CEM 프로젝트의 기존 테이블 이름 확인 필요
- `verify_` 접두사로 충돌 방지
- 함수/트리거 이름도 `verify_` 접두사 사용

## CEM 프로젝트 확인 사항

CEM 프로젝트에서 다음을 확인하세요:

1. **기존 테이블 목록**:
   ```sql
   SELECT table_name 
   FROM information_schema.tables 
   WHERE table_schema = 'public';
   ```

2. **기존 함수 목록**:
   ```sql
   SELECT routine_name 
   FROM information_schema.routines 
   WHERE routine_schema = 'public';
   ```

3. **충돌 가능성 확인**:
   - `verification_jobs` 같은 이름의 테이블이 있는지
   - `verify_` 접두사를 사용하는 테이블이 있는지

## 설치 방법

### 옵션 1: 같은 DB 사용

1. CEM의 Supabase 프로젝트 접속
2. SQL Editor 열기
3. `database/schema-shared-db.sql` 실행
4. `database/functions.sql` 실행 (함수 이름 수정 필요)
5. `database/views.sql` 실행 (뷰 이름 수정 필요)

### 옵션 2: 별도 DB 사용

1. 새 Supabase 프로젝트 생성
2. SQL Editor 열기
3. `database/schema-separate-db.sql` 실행
4. `database/functions.sql` 실행
5. `database/views.sql` 실행

## 환경 변수 설정

### 옵션 1: 같은 DB 사용

```env
# CEM과 동일한 값 사용
DATABASE_URL=postgresql://postgres:password@db.xxx.supabase.co:5432/postgres
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_ANON_KEY=xxx
SUPABASE_SERVICE_ROLE_KEY=xxx
```

### 옵션 2: 별도 DB 사용

```env
# 검증 서비스 전용 Supabase 프로젝트
DATABASE_URL=postgresql://postgres:password@db.yyy.supabase.co:5432/postgres
SUPABASE_URL=https://yyy.supabase.co
SUPABASE_ANON_KEY=xxx
SUPABASE_SERVICE_ROLE_KEY=xxx
```

## 마이그레이션 전략

### 같은 DB 사용 시

1. CEM 프로젝트의 기존 테이블 확인
2. `verify_` 접두사로 충돌 방지
3. 점진적 배포 (테스트 환경에서 먼저)

### 별도 DB 사용 시

1. 새 Supabase 프로젝트 생성
2. 스키마 전체 실행
3. 환경 변수만 변경하면 됨

## 최종 권장사항

**같은 DB 사용 (옵션 1)**을 추천합니다.

이유:
- CEM과 검증 서비스는 밀접하게 연관됨
- 사용자 정보 공유 필요
- 비용 효율성
- 관리 편의성

단, CEM 프로젝트의 기존 테이블 구조를 먼저 확인하고 충돌이 없도록 `verify_` 접두사를 사용하세요.




