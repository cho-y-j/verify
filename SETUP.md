# 검증 서비스 설정 가이드

## 1. 레포지토리 클론

```bash
git clone https://github.com/cho-y-j/verify.git
cd verify
```

## 2. 의존성 설치

```bash
npm install
```

## 3. 환경 변수 설정

`.env.example` 파일을 복사하여 `.env` 파일 생성:

```bash
# Windows
copy .env.example .env

# Mac/Linux
cp .env.example .env
```

`.env` 파일을 열어서 실제 값으로 수정하세요.

## 4. 로컬 실행

```bash
# 개발 모드 (자동 재시작)
npm run dev

# 또는 프로덕션 빌드
npm run build
npm start
```

서버가 `http://localhost:3000`에서 실행됩니다.

## 5. 테스트

### 헬스 체크
```bash
curl http://localhost:3000/api/verify/health
```

### KOSHA 검증 테스트
```bash
node test-api.js
```

## 6. GitHub에 푸시

```bash
git add .
git commit -m "Initial commit: Verification Service"
git push origin main
```

## 7. Vercel 배포

1. Vercel 대시보드에서 "Add New Project"
2. GitHub 레포지토리 선택: `cho-y-j/verify`
3. 환경 변수 설정 (`.env` 파일의 내용)
4. Deploy

## 문제 해결

### 포트가 이미 사용 중
`.env` 파일에서 `PORT=3001` 등으로 변경

### OCR이 작동하지 않음
- Google Vision API 키 확인
- API 키가 활성화되어 있는지 확인

### QR 코드를 찾을 수 없음
- 이미지에 QR 코드가 명확하게 보이는지 확인
- 이미지 품질 확인




