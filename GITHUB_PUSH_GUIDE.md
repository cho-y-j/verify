# GitHub에 푸시하기 - 수동 가이드

## 사전 준비

1. **Git 설치 확인**
   - Git이 설치되어 있지 않다면: https://git-scm.com/download/win
   - 설치 후 터미널을 재시작하세요

2. **GitHub 인증 설정**
   - Personal Access Token 생성 필요 (GitHub → Settings → Developer settings → Personal access tokens)
   - 또는 GitHub CLI 사용: `gh auth login`

## 푸시 단계

### 방법 1: 배치 스크립트 사용 (권장)

1. `verification-service` 폴더로 이동
2. `push-to-github.bat` 파일을 더블클릭하거나 실행

### 방법 2: 수동 명령어 실행

`verification-service` 폴더에서 다음 명령어를 순서대로 실행:

```bash
# 1. Git 초기화 (처음 한 번만)
git init

# 2. 원격 저장소 연결
git remote add origin https://github.com/cho-y-j/verify.git
# 이미 연결되어 있다면:
# git remote set-url origin https://github.com/cho-y-j/verify.git

# 3. 파일 추가
git add .

# 4. 커밋
git commit -m "feat: 이미지 미리보기 및 데이터 수동 수정 기능 추가

- 이미지 업로드 시 미리보기 표시
- 추출된 데이터를 편집 가능한 입력 필드로 변경
- 수정된 데이터로 검증 기능 구현
- 두 단계 검증 프로세스 (추출 → 검증)
- OCR 오류 시 사용자 수정 가능"

# 5. 브랜치 이름 설정
git branch -M main

# 6. GitHub에 푸시
git push -u origin main
```

## 인증 문제 해결

### Personal Access Token 사용
1. GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic)
2. "Generate new token" 클릭
3. `repo` 권한 선택
4. 토큰 생성 후 복사
5. 푸시 시 비밀번호 대신 토큰 사용

### GitHub CLI 사용
```bash
gh auth login
git push -u origin main
```

## 확인

푸시 완료 후 다음 URL에서 확인:
https://github.com/cho-y-j/verify

## 최신 변경사항

이번 커밋에 포함된 내용:
- ✅ 이미지 미리보기 기능
- ✅ 추출된 데이터 수동 수정 기능
- ✅ 수정된 데이터로 검증 기능
- ✅ 두 단계 검증 프로세스
- ✅ OCR 오류 시 사용자 수정 가능

