require('dotenv').config();
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

async function testUpload() {
  const imagePath = path.join(__dirname, '..', '1_12.jpg');
  
  console.log('이미지 경로:', imagePath);
  console.log('파일 존재 여부:', fs.existsSync(imagePath));
  console.log('이미지 업로드 테스트 시작...\n');
  
  const form = new FormData();
  form.append('image', fs.createReadStream(imagePath));
  
  try {
    const response = await axios.post('http://localhost:3000/api/verify/kosha/upload', form, {
      headers: form.getHeaders(),
      timeout: 60000
    });
    
    console.log('✅ 성공!');
    console.log(JSON.stringify(response.data, null, 2));
  } catch (error) {
    console.log('❌ 에러 상태:', error.response?.status);
    console.log('에러 응답:', JSON.stringify(error.response?.data, null, 2));
    if (error.message) {
      console.log('에러 메시지:', error.message);
    }
  }
}

testUpload();

