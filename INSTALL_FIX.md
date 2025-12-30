# 패키지 설치 문제 해결

## 문제
npm install이 실패하는 경우가 있습니다. 다음 방법을 시도하세요.

## 해결 방법

### 방법 1: 직접 터미널에서 실행
PowerShell이나 명령 프롬프트를 열고:

```powershell
cd C:\cursor\edu\verification-service
npm install
```

### 방법 2: Node.js 경로 확인
Node.js가 PATH에 있는지 확인:

```powershell
node --version
npm --version
```

### 방법 3: 수동 설치
필수 패키지만 먼저 설치:

```powershell
npm install express dotenv cors
npm install pg
npm install tsx typescript --save-dev
```

### 방법 4: Google Cloud Vision 제외
OCR이 필요 없으면 일시적으로 제외:

```powershell
npm install --ignore-scripts
```

## 서버 실행

설치 후:

```powershell
npm run dev
```

또는:

```powershell
npx tsx src/index.ts
```




