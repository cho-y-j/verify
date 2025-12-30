# 배포 가이드

## 배포 전략

이 서비스는 **독립적으로 배포**됩니다.

- ✅ 별도 GitHub 레포지토리
- ✅ 별도 Vercel 프로젝트
- ✅ CEM과 같은 Supabase DB 사용 (선택)

## 1. GitHub 레포지토리 생성

1. GitHub에서 새 레포지토리 생성: `verification-service`
2. 로컬에서 초기화:

```bash
cd verification-service
git init
git add .
git commit -m "Initial commit: Verification Service"
git remote add origin https://github.com/cho-y-j/verification-service.git
git push -u origin main
```

## 2. Vercel 배포

### 방법 1: Vercel CLI

```bash
npm i -g vercel
vercel login
cd verification-service
vercel
```

### 방법 2: Vercel 대시보드

1. Vercel 대시보드 접속
2. "Add New Project" 클릭
3. GitHub 레포지토리 선택
4. 환경 변수 설정
5. Deploy

## 3. 환경 변수 설정 (Vercel)

Vercel 대시보드 → Settings → Environment Variables에서 설정:

### 필수
- `DATABASE_URL` 또는 `SUPABASE_URL` + 키들
- `GOOGLE_CLOUD_VISION_API_KEY`
- `JWT_SECRET`

### 선택
- `KOSHA_API_BASE_URL` (기본값 사용 가능)
- `MAX_FILE_SIZE`
- `CORS_ORIGIN`

## 4. 데이터베이스 설정

### 옵션 A: CEM과 같은 DB 사용 (추천)

CEM의 Supabase 인스턴스를 그대로 사용:
- 같은 `DATABASE_URL` 사용
- 검증 관련 테이블만 추가

### 옵션 B: 별도 DB 사용

새로운 Supabase 프로젝트 생성:
- 독립적으로 관리
- 완전히 분리

## 5. CEM 프로젝트 연동

CEM 프로젝트에서 검증 서비스 API 호출:

```typescript
// 환경 변수
VERIFICATION_API_URL=https://verification-service.vercel.app

// 사용
const response = await fetch(
  `${process.env.VERIFICATION_API_URL}/api/verify/kosha`,
  { ... }
);
```

## 6. 도메인 설정 (선택)

Vercel에서 커스텀 도메인 설정:
- `verification.yourdomain.com`
- 또는 서브도메인 사용

## 배포 후 확인

1. 헬스 체크: `GET https://your-service.vercel.app/api/verify/health`
2. API 테스트: `test-api.js` 수정하여 실제 URL로 테스트
3. CEM 연동 테스트




