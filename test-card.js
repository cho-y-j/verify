require('dotenv').config();
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

async function testCard() {
  const imagePath = path.join(__dirname, '1_2.JPG');
  
  console.log('=== 카드 형식 이수증 테스트 ===\n');
  console.log('이미지 경로:', imagePath);
  console.log('파일 존재:', fs.existsSync(imagePath));
  
  const form = new FormData();
  form.append('image', fs.createReadStream(imagePath));
  
  try {
    const response = await axios.post('http://localhost:3000/api/verify/kosha/extract', form, {
      headers: form.getHeaders(),
      timeout: 60000
    });
    
    console.log('\n✅ 추출 성공!');
    console.log('추출된 데이터:', JSON.stringify(response.data, null, 2));
    
  } catch (error) {
    console.log('\n❌ 에러 상태:', error.response?.status);
    console.log('에러 응답:', JSON.stringify(error.response?.data, null, 2));
  }
}

testCard();

