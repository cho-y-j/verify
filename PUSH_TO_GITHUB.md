# GitHub에 푸시하기

## 사전 준비

1. Git 설치 확인
```bash
git --version
```

2. GitHub 계정 로그인 확인
```bash
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

## 푸시 단계

### 1. verification-service 폴더로 이동

```bash
cd verification-service
```

### 2. Git 초기화 (처음 한 번만)

```bash
git init
```

### 3. 원격 레포지토리 연결

```bash
git remote add origin https://github.com/cho-y-j/verify.git
```

이미 연결되어 있다면:
```bash
git remote set-url origin https://github.com/cho-y-j/verify.git
```

### 4. 파일 추가

```bash
git add .
```

### 5. 커밋

```bash
git commit -m "Initial commit: Verification Service

- KOSHA 교육이수증 검증 기능
- OCR 처리 (Google Vision API)
- QR 코드 추출
- 통합 검증 플로우
- API 엔드포인트 구현"
```

### 6. 브랜치 이름 설정 (필요시)

```bash
git branch -M main
```

### 7. GitHub에 푸시

```bash
git push -u origin main
```

## 문제 해결

### 인증 오류
GitHub Personal Access Token이 필요할 수 있습니다:
1. GitHub → Settings → Developer settings → Personal access tokens
2. 토큰 생성 (repo 권한)
3. 푸시 시 토큰을 비밀번호로 사용

### 이미 파일이 있는 경우
```bash
git pull origin main --allow-unrelated-histories
git push -u origin main
```

### 강제 푸시 (주의!)
```bash
git push -u origin main --force
```

## 확인

GitHub 레포지토리에서 확인:
https://github.com/cho-y-j/verify




