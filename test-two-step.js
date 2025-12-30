require('dotenv').config();
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

async function testTwoStep() {
  const imagePath = path.join(__dirname, '..', '1_12.jpg');
  
  console.log('=== 두 단계 검증 테스트 ===\n');
  console.log('이미지 경로:', imagePath);
  
  // 1단계: 데이터 추출
  console.log('\n📋 1단계: 데이터 추출...');
  const form = new FormData();
  form.append('image', fs.createReadStream(imagePath));
  
  try {
    const extractResponse = await axios.post('http://localhost:3000/api/verify/kosha/extract', form, {
      headers: form.getHeaders(),
      timeout: 60000
    });
    
    console.log('\n✅ 추출 성공!');
    console.log('추출된 데이터:', JSON.stringify(extractResponse.data.extractedData, null, 2));
    
    const { extractedData, qrData } = extractResponse.data;
    
    // 2단계: 검증
    console.log('\n🔍 2단계: 검증 수행...');
    const verifyResponse = await axios.post('http://localhost:3000/api/verify/kosha', {
      qrData,
      extractedData
    }, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 60000
    });
    
    console.log('\n✅ 검증 완료!');
    console.log('결과:', JSON.stringify(verifyResponse.data, null, 2));
    
  } catch (error) {
    console.log('❌ 에러 상태:', error.response?.status);
    console.log('에러 응답:', JSON.stringify(error.response?.data, null, 2));
    if (error.message) {
      console.log('에러 메시지:', error.message);
    }
  }
}

testTwoStep();

