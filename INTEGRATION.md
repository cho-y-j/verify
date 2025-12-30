# CEM 프로젝트 통합 가이드

## 개요

검증 서비스는 독립적으로 배포되며, CEM 프로젝트에서 API로 호출합니다.

## 통합 방법

### 1. CEM 프로젝트 환경 변수 추가

CEM 프로젝트의 `.env` 파일에 추가:

```env
# 검증 서비스 API URL
VERIFICATION_API_URL=https://verification-service.vercel.app
```

### 2. CEM에서 검증 서비스 호출

#### 예시: KOSHA 교육이수증 검증

```typescript
// CEM 프로젝트 내부
async function verifyKoshaCertificate(
  qrData: { q: string; ptSignature: string },
  extractedData: { name: string; registrationNumber: string; birthDate: string }
) {
  const response = await fetch(
    `${process.env.VERIFICATION_API_URL}/api/verify/kosha`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        qrData,
        extractedData
      })
    }
  );

  if (!response.ok) {
    throw new Error('검증 서비스 호출 실패');
  }

  return await response.json();
}
```

### 3. 기존 검증 로직 교체

CEM 프로젝트에서:
- 기존 RIMS 검증 로직 → 검증 서비스 API 호출로 변경
- 기존 주기적 검증 → 검증 서비스 스케줄러 사용

## 마이그레이션 계획

### 1단계: 검증 서비스 배포
- ✅ 검증 서비스 완성
- ✅ GitHub 레포 생성
- ✅ Vercel 배포

### 2단계: CEM 연동
- CEM에서 검증 서비스 API 호출로 변경
- 기존 검증 로직 제거
- 테스트 및 검증

### 3단계: 기존 검증 로직 이전
- RIMS 검증 로직 → 검증 서비스로 이전
- 주기적 검증 스케줄러 → 검증 서비스로 이전

## API 사용 예시

### KOSHA 검증

```typescript
// CEM 프로젝트
const result = await fetch('https://verification-service.vercel.app/api/verify/kosha', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    qrData: {
      q: '...',
      ptSignature: '...'
    },
    extractedData: {
      name: '...',
      registrationNumber: '...',
      birthDate: '...'
    }
  })
});

const verificationResult = await result.json();
if (verificationResult.isValid) {
  // 검증 성공 처리
} else {
  // 검증 실패 처리
}
```

## 장점

1. **독립성**: 검증 서비스만 독립적으로 업데이트 가능
2. **재사용성**: 다른 프로젝트에서도 사용 가능
3. **확장성**: 새로운 검증 타입 추가 용이
4. **유지보수**: 검증 로직이 한 곳에 집중




