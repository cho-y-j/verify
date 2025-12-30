const { QRCodeService } = require('./dist/services/qrcode.service');
const path = require('path');

async function test() {
  const qrService = new QRCodeService();
  const imagePath = path.join(__dirname, '..', '1_12.jpg');
  
  console.log('이미지 경로:', imagePath);
  console.log('QR 코드 추출 시작...');
  
  try {
    const result = await qrService.extractQRCodeFromImage(imagePath);
    
    if (result) {
      console.log('✅ QR 코드 추출 성공!');
      console.log('q:', result.q?.substring(0, 50) + '...');
      console.log('ptSignature:', result.ptSignature?.substring(0, 50) + '...');
      console.log('url:', result.url?.substring(0, 100) + '...');
    } else {
      console.log('❌ QR 코드 추출 실패');
    }
  } catch (error) {
    console.error('에러:', error);
  }
}

test();

