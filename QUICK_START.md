# 빠른 시작 가이드

## 1. 프로젝트 클론 (GitHub에서)

```bash
git clone https://github.com/cho-y-j/verify.git
cd verify
```

## 2. 환경 변수 설정

`.env` 파일을 생성하고 `ENV_SETUP.md` 파일의 내용을 복사하세요.

```bash
# Windows PowerShell
New-Item -Path .env -ItemType File
# VS Code로 열어서 ENV_SETUP.md의 내용 복사
```

## 3. 의존성 설치

```bash
npm install
```

## 4. 서버 실행

```bash
# 개발 모드 (자동 재시작)
npm run dev

# 또는 프로덕션 빌드
npm run build
npm start
```

## 5. 테스트

### 헬스 체크
브라우저에서 열기: http://localhost:3000/api/verify/health

또는 PowerShell:
```powershell
Invoke-WebRequest -Uri http://localhost:3000/api/verify/health
```

### KOSHA 검증 테스트
```bash
node test-api.js
```

## 6. API 엔드포인트

- `GET /` - 서비스 정보
- `GET /api/verify/health` - 헬스 체크
- `POST /api/verify/kosha` - KOSHA 검증 (이미 추출된 데이터)
- `POST /api/verify/kosha/upload` - KOSHA 검증 (이미지 업로드)

## 문제 해결

### 포트가 이미 사용 중
`.env` 파일에서 `PORT=3001` 등으로 변경

### 모듈을 찾을 수 없음
```bash
npm install
```

### OCR이 작동하지 않음
- Google Vision API 키 확인
- API 키가 활성화되어 있는지 확인




