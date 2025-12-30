# 검증 서비스 테스트 가이드

## 1. 설치

```bash
cd verification-service
npm install
```

## 2. 환경 변수 설정

`.env` 파일이 이미 생성되어 있습니다. 필요시 수정하세요.

## 3. 서버 실행

```bash
npm run dev
```

서버가 `http://localhost:3000`에서 실행됩니다.

## 4. 테스트 방법

### 방법 1: API 테스트 스크립트 사용

```bash
# 다른 터미널에서
node test-api.js
```

### 방법 2: curl 사용

#### 헬스 체크
```bash
curl http://localhost:3000/api/verify/health
```

#### KOSHA 검증 (직접 데이터)
```bash
curl -X POST http://localhost:3000/api/verify/kosha \
  -H "Content-Type: application/json" \
  -d '{
    "qrData": {
      "q": "E91B30DEE6C82E6756A1D33A75482F8A3A48833A9C4FC2EA644E6D59B3849444",
      "ptSignature": "S+hd9DJjhB8dxwsGssoWdzrQk3s+pN4GPxA0DOSjbSP4b5U3yZSgwpLkuTwUjAh7TQWUrccoGBaq8w9U2xmIJUxeDfnTkWAcwGA39oALO0k="
    },
    "extractedData": {
      "name": "강신성",
      "registrationNumber": "2017-044-00710",
      "birthDate": "1988.12.14"
    }
  }'
```

#### KOSHA 통합 검증 (이미지 업로드)
```bash
curl -X POST http://localhost:3000/api/verify/kosha/upload \
  -F "image=@../1_12.jpg"
```

### 방법 3: Postman 사용

1. `POST http://localhost:3000/api/verify/kosha`
2. Body → raw → JSON 선택
3. 위의 JSON 데이터 입력
4. Send

## 5. 예상 결과

### 성공 응답
```json
{
  "isValid": true,
  "documentType": "KOSHA_CERTIFICATE",
  "matchDetails": {
    "name": true,
    "registrationNumber": true,
    "birthDate": true
  },
  "extractedData": { ... },
  "originalData": { ... },
  "verifiedAt": "2025-12-24T...",
  "message": "검증 완료: 모든 정보가 일치합니다."
}
```

### 실패 응답
```json
{
  "isValid": false,
  "documentType": "KOSHA_CERTIFICATE",
  "matchDetails": { ... },
  "error": "검증 중 오류가 발생했습니다."
}
```

## 6. 디버깅

### 문제: QR 코드를 찾을 수 없음
- 이미지에 QR 코드가 명확하게 보이는지 확인
- 이미지 품질 확인 (해상도, 선명도)

### 문제: OCR 오인식
- Google Vision API 키 확인
- 이미지 품질 확인
- OCR 결과의 rawText 필드 확인

### 문제: KOSHA API 호출 실패
- 네트워크 연결 확인
- q, ptSignature 값이 올바른지 확인

## 7. 로그 확인

서버 콘솔에서 다음 로그를 확인하세요:
- QR 코드 추출 성공/실패
- OCR 처리 결과
- KOSHA API 호출 결과
- 검증 결과




