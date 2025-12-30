# GitHub 레포지토리 설정 가이드

## 1. Git 초기화 및 원격 레포지토리 연결

```bash
cd verification-service

# Git 초기화 (이미 되어 있을 수 있음)
git init

# 원격 레포지토리 추가
git remote add origin https://github.com/cho-y-j/verify.git

# 또는 이미 있다면
git remote set-url origin https://github.com/cho-y-j/verify.git
```

## 2. 파일 추가 및 커밋

```bash
# 모든 파일 추가
git add .

# 커밋
git commit -m "Initial commit: Verification Service"

# 또는 상세한 커밋 메시지
git commit -m "feat: 검증 서비스 초기 구현

- KOSHA 교육이수증 검증 기능
- OCR 처리 (Google Vision API)
- QR 코드 추출
- 통합 검증 플로우
- API 엔드포인트 구현"
```

## 3. GitHub에 푸시

```bash
# 메인 브랜치로 푸시
git branch -M main
git push -u origin main
```

## 4. 확인

GitHub 레포지토리에서 파일이 올라갔는지 확인:
https://github.com/cho-y-j/verify




