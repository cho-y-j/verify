require('dotenv').config();
const path = require('path');

// tsx로 실행해야 하므로 동적 import 사용
const { QRCodeService } = require('./src/services/qrcode.service.ts');

async function test() {
  const qrService = new QRCodeService();
  const imagePath = path.join(__dirname, '..', '1_12.jpg');
  
  console.log('이미지 경로:', imagePath);
  console.log('QR 코드 추출 시작...\n');
  
  try {
    const result = await qrService.extractQRCodeFromImage(imagePath);
    
    if (result) {
      console.log('\n✅ QR 코드 추출 성공!');
      console.log('q:', result.q?.substring(0, 50) + '...');
      console.log('ptSignature:', result.ptSignature?.substring(0, 50) + '...');
      console.log('url:', result.url?.substring(0, 100) + '...');
    } else {
      console.log('\n❌ QR 코드 추출 실패');
    }
  } catch (error) {
    console.error('\n에러:', error);
    console.error('스택:', error.stack);
  }
}

test();

