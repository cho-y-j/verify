# 환경 변수 설정 가이드

## 로컬 테스트용 .env 파일 생성

`verification-service` 폴더에 `.env` 파일을 생성하고 아래 내용을 복사하세요.

```env
# ============================================================
# 데이터베이스 (Supabase) - CEM과 공유
# ============================================================
DATABASE_URL=postgresql://postgres:cho2239148!@db.zlgehckxiuhjpfjlaycf.supabase.co:5432/postgres
SUPABASE_URL=https://zlgehckxiuhjpfjlaycf.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpsZ2VoY2t4aXVoanBmamxheWNmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjEyNDg3NDksImV4cCI6MjA3NjgyNDc0OX0.d9DYocitFQ4KXS8K1oHWnFFmD04GAJixD3k56PhFrRA
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpsZ2VoY2t4aXVoanBmamxheWNmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MTI0ODc0OSwiZXhwIjoyMDc2ODI0NzQ5fQ.C_y6c_VDMcZT6-MkaVMvx9UIElJ5Ks7dzEXYHw2ddws

# ============================================================
# KOSHA API
# ============================================================
KOSHA_API_BASE_URL=https://portal-edu.kosha.or.kr
KOSHA_API_ENDPOINT=/api/portal24/bizG/p/GSECH03001/selectTrneInfo

# ============================================================
# Google Cloud Vision API (OCR)
# ============================================================
GOOGLE_CLOUD_VISION_API_KEY=AIzaSyB2TuB8vQNHOEiQtJmgz7y5pfJGwzFiJ1U

# ============================================================
# 파일 업로드 설정
# ============================================================
MAX_FILE_SIZE=10485760
ALLOWED_FILE_TYPES=jpg,jpeg,png,pdf
UPLOAD_DIR=./uploads

# ============================================================
# 서버 설정
# ============================================================
PORT=3000
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000,http://localhost:5173

# ============================================================
# JWT 인증 (선택)
# ============================================================
JWT_SECRET=2b01a0373486fd037fee7c5ec46153154a4577c855276a3bb39c00942cc668c8
```

## Windows에서 .env 파일 생성 방법

### 방법 1: PowerShell 사용
```powershell
cd verification-service
New-Item -Path .env -ItemType File -Force
# 그 다음 메모장이나 VS Code로 열어서 위 내용 복사
```

### 방법 2: VS Code 사용
1. VS Code에서 `verification-service` 폴더 열기
2. 새 파일 생성: `.env`
3. 위의 환경 변수 내용 복사/붙여넣기

### 방법 3: 명령 프롬프트 사용
```cmd
cd verification-service
type nul > .env
# 그 다음 메모장으로 열어서 위 내용 복사
```

## 로컬 테스트 실행

1. 의존성 설치
```bash
cd verification-service
npm install
```

2. 서버 실행
```bash
npm run dev
```

3. 테스트
- 브라우저에서 `http://localhost:3000` 접속
- 또는 `test-api.js` 실행

## 주의사항

- `.env` 파일은 `.gitignore`에 포함되어 있어 GitHub에 업로드되지 않습니다.
- 실제 프로덕션 환경에서는 환경 변수를 Vercel 대시보드에서 설정하세요.




