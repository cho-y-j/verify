# 검증 서비스 (Verification Service)

서류 검증을 위한 독립형 API 서비스입니다. KOSHA, RIMS, 정부 API 등 다양한 검증을 통합 제공합니다.

## 주요 기능

- ✅ **KOSHA 교육이수증 검증**: QR 코드 기반 원본 데이터 확인
- 🔄 **RIMS 운전면허 검증**: 운전면허 진위 확인 (예정)
- 🔄 **정부 API 검증**: 다양한 정부 API 통합 (예정)
- ✅ **OCR 처리**: Google Vision API를 통한 텍스트 추출
- ✅ **QR 코드 추출**: 이미지에서 QR 코드 자동 추출
- ✅ **통합 검증 플로우**: 업로드 → OCR → QR 추출 → 검증
- 🔄 **지속적 검증**: 주기적 재검증 및 만료일 추적 (예정)

## 기술 스택

- **Runtime**: Node.js 20+
- **Framework**: Express.js
- **Language**: TypeScript
- **OCR**: Google Cloud Vision API
- **QR Code**: qrcode-reader + Jimp
- **Database**: PostgreSQL (Supabase)
- **Deployment**: Vercel (서버리스)

## 빠른 시작

### 1. 프로젝트 클론

```bash
git clone https://github.com/cho-y-j/verify.git
cd verify
```

### 2. 의존성 설치

```bash
npm install
```

### 3. 환경 변수 설정

`.env` 파일을 생성하고 `ENV_SETUP.md` 파일의 내용을 참고하세요.

**Windows PowerShell:**
```powershell
New-Item -Path .env -ItemType File
# VS Code로 열어서 ENV_SETUP.md의 내용 복사
```

자세한 내용은 [ENV_SETUP.md](./ENV_SETUP.md)를 참고하세요.

### 4. 서버 실행

```bash
# 개발 모드 (자동 재시작)
npm run dev

# 또는 프로덕션 빌드
npm run build
npm start
```

서버가 `http://localhost:3000`에서 실행됩니다.

## API 엔드포인트

### 헬스 체크
```
GET /api/verify/health
```

### KOSHA 검증 (이미 추출된 데이터)
```
POST /api/verify/kosha
Content-Type: application/json

{
  "qrData": {
    "q": "E91B30DEE6C82E6756A1D33A75482F8A3A48833A9C4FC2EA644E6D59B3849444",
    "ptSignature": "S+hd9DJjhB8dxwsGssoWdzrQk3s+pN4GPxA0DOSjbSP4b5U3yZSgwpLkuTwUjAh7TQWUrccoGBaq8w9U2xmIJUxeDfnTkWAcwGA39oALO0k="
  },
  "extractedData": {
    "name": "홍길동",
    "birthDate": "1988.12.14",
    "registrationNumber": "12345678"
  }
}
```

### KOSHA 검증 (이미지 업로드)
```
POST /api/verify/kosha/upload
Content-Type: multipart/form-data

Form Data:
  image: [파일]
```

## 테스트

### 헬스 체크
```bash
curl http://localhost:3000/api/verify/health
```

### 이미지 업로드 테스트
```bash
node test-api.js
```

## 최신 기능 (2024-12-30)

- ✅ **이미지 미리보기**: 파일 선택 시 실제 이미지 표시
- ✅ **데이터 수동 수정**: OCR 오류 시 사용자가 직접 수정 가능
- ✅ **두 단계 검증 프로세스**: 데이터 추출 → 검증
- ✅ **수정된 데이터로 검증**: 사용자가 수정한 데이터로 최종 검증

## 문서

- [빠른 시작 가이드](./QUICK_START.md)
- [환경 변수 설정](./ENV_SETUP.md)
- [GitHub 푸시 가이드](./GITHUB_PUSH_GUIDE.md) ⭐ 새로 추가
- [배포 가이드](./DEPLOYMENT.md)
- [통합 가이드](./INTEGRATION.md)

## 프로젝트 구조

```
verification-service/
├── src/
│   ├── routes/          # API 라우트
│   ├── services/        # 비즈니스 로직
│   ├── types/           # TypeScript 타입 정의
│   └── index.ts         # 진입점
├── test-api.js          # 테스트 스크립트
├── package.json
├── tsconfig.json
└── vercel.json          # Vercel 배포 설정
```

## 환경 변수

필수 환경 변수는 `ENV_SETUP.md`를 참고하세요.

주요 환경 변수:
- `DATABASE_URL`: PostgreSQL 연결 문자열
- `GOOGLE_CLOUD_VISION_API_KEY`: Google Vision API 키
- `KOSHA_API_BASE_URL`: KOSHA API 기본 URL
- `PORT`: 서버 포트 (기본값: 3000)

## 배포

### Vercel 배포

1. Vercel 대시보드에서 프로젝트 추가
2. GitHub 레포지토리 연결
3. 환경 변수 설정
4. 배포

자세한 내용은 [DEPLOYMENT.md](./DEPLOYMENT.md)를 참고하세요.

## 라이선스

MIT
