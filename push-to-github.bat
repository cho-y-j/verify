@echo off
chcp 65001 >nul
echo ========================================
echo GitHub에 푸시하기
echo ========================================
echo.

REM Git 설치 확인
where git >nul 2>&1
if %errorlevel% neq 0 (
    echo [오류] Git이 설치되어 있지 않습니다.
    echo Git을 설치해주세요: https://git-scm.com/download/win
    pause
    exit /b 1
)

echo [1/7] Git 설치 확인 완료
echo.

REM verification-service 디렉토리로 이동
cd /d "%~dp0"
echo [2/7] 현재 디렉토리: %CD%
echo.

REM Git 초기화 (이미 있으면 스킵)
if not exist .git (
    echo [3/7] Git 저장소 초기화...
    git init
    if %errorlevel% neq 0 (
        echo [오류] Git 초기화 실패
        pause
        exit /b 1
    )
) else (
    echo [3/7] Git 저장소가 이미 존재합니다.
)
echo.

REM 원격 저장소 설정
echo [4/7] 원격 저장소 설정...
git remote remove origin 2>nul
git remote add origin https://github.com/cho-y-j/verify.git
if %errorlevel% neq 0 (
    echo [경고] 원격 저장소 설정 실패 (이미 설정되어 있을 수 있습니다)
)
echo.

REM 파일 추가
echo [5/7] 변경사항 추가...
git add .
if %errorlevel% neq 0 (
    echo [오류] 파일 추가 실패
    pause
    exit /b 1
)
echo.

REM 커밋
echo [6/7] 커밋 생성...
if exist COMMIT_MESSAGE.txt (
    echo 커밋 메시지 파일을 읽는 중...
    git commit -F COMMIT_MESSAGE.txt
) else (
    git commit -m "feat: 이미지 미리보기 및 데이터 수동 수정 기능 추가

- 이미지 업로드 시 미리보기 표시
- 추출된 데이터를 편집 가능한 입력 필드로 변경
- 수정된 데이터로 검증 기능 구현
- 두 단계 검증 프로세스 (추출 → 검증)
- OCR 오류 시 사용자 수정 가능"
)
if %errorlevel% neq 0 (
    echo [경고] 커밋 실패 (변경사항이 없을 수 있습니다)
)
echo.

REM 브랜치 이름 설정
git branch -M main 2>nul
echo.

REM 푸시
echo [7/7] GitHub에 푸시...
echo.
echo 주의: GitHub 인증이 필요할 수 있습니다.
echo Personal Access Token을 사용하거나 GitHub CLI를 사용해주세요.
echo.
git push -u origin main
if %errorlevel% neq 0 (
    echo.
    echo [오류] 푸시 실패
    echo.
    echo 해결 방법:
    echo 1. GitHub Personal Access Token 생성
    echo    - GitHub ^> Settings ^> Developer settings ^> Personal access tokens
    echo    - repo 권한 부여
    echo 2. 푸시 시 토큰을 비밀번호로 사용
    echo 3. 또는 GitHub CLI 사용: gh auth login
    echo.
    pause
    exit /b 1
)

echo.
echo ========================================
echo ✅ 푸시 완료!
echo ========================================
echo.
echo 저장소: https://github.com/cho-y-j/verify
echo.
pause

