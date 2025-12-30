/**
 * 검증 서비스 API 테스트 스크립트
 */
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:3000';

/**
 * KOSHA 검증 테스트 (QR 데이터 + OCR 데이터 직접 전송)
 */
async function testKoshaVerification() {
  console.log('=== KOSHA 검증 테스트 (직접 데이터) ===\n');
  
  try {
    const response = await axios.post(`${API_BASE_URL}/api/verify/kosha`, {
      qrData: {
        q: 'E91B30DEE6C82E6756A1D33A75482F8A3A48833A9C4FC2EA644E6D59B3849444',
        ptSignature: 'S+hd9DJjhB8dxwsGssoWdzrQk3s+pN4GPxA0DOSjbSP4b5U3yZSgwpLkuTwUjAh7TQWUrccoGBaq8w9U2xmIJUxeDfnTkWAcwGA39oALO0k='
      },
      extractedData: {
        name: '강신성',
        registrationNumber: '2017-044-00710',
        birthDate: '1988.12.14'
      }
    });

    console.log('검증 결과:');
    console.log(JSON.stringify(response.data, null, 2));
    console.log('\n✓ 검증 성공!');
  } catch (error) {
    console.error('검증 실패:', error.response?.data || error.message);
  }
}

/**
 * KOSHA 통합 검증 테스트 (이미지 업로드)
 */
async function testKoshaUpload() {
  console.log('\n=== KOSHA 통합 검증 테스트 (이미지 업로드) ===\n');
  
  const imagePath = path.join(__dirname, '..', '1_12.jpg');
  
  if (!fs.existsSync(imagePath)) {
    console.log('⚠ 테스트 이미지가 없습니다:', imagePath);
    console.log('직접 데이터 테스트만 실행합니다.\n');
    return;
  }

  try {
    const formData = new FormData();
    formData.append('image', fs.createReadStream(imagePath));

    const response = await axios.post(
      `${API_BASE_URL}/api/verify/kosha/upload`,
      formData,
      {
        headers: formData.getHeaders(),
        maxContentLength: Infinity,
        maxBodyLength: Infinity
      }
    );

    console.log('검증 결과:');
    console.log(JSON.stringify(response.data, null, 2));
    console.log('\n✓ 통합 검증 성공!');
  } catch (error) {
    console.error('통합 검증 실패:', error.response?.data || error.message);
  }
}

/**
 * 헬스 체크
 */
async function testHealth() {
  console.log('=== 헬스 체크 ===\n');
  
  try {
    const response = await axios.get(`${API_BASE_URL}/api/verify/health`);
    console.log('서비스 상태:', response.data);
    console.log('✓ 서비스 정상 작동 중\n');
  } catch (error) {
    console.error('서비스 연결 실패:', error.message);
    console.log('서버가 실행 중인지 확인해주세요.\n');
  }
}

/**
 * 메인 실행
 */
async function main() {
  console.log('검증 서비스 API 테스트\n');
  console.log('API URL:', API_BASE_URL);
  console.log('='.repeat(50));
  console.log();

  // 1. 헬스 체크
  await testHealth();

  // 2. 직접 데이터 검증 테스트
  await testKoshaVerification();

  // 3. 이미지 업로드 통합 테스트
  await testKoshaUpload();

  console.log('\n' + '='.repeat(50));
  console.log('테스트 완료');
}

main().catch(console.error);




