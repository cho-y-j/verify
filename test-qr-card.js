require('dotenv').config();

async function testQRCard() {
  // 동적 import 사용
  const { QRCodeService } = await import('./src/services/qrcode.service.ts');
  const path = require('path');
  
  const qrService = new QRCodeService();
  const imagePath = path.join(__dirname, '1_2.JPG');
  
  console.log('=== 카드 형식 QR 코드 테스트 ===\n');
  console.log('이미지 경로:', imagePath);
  
  try {
    const result = await qrService.extractQRCodeFromImage(imagePath);
    
    if (result) {
      console.log('\n✅ QR 코드 추출 성공!');
      console.log('q:', result.q?.substring(0, 50) + '...');
      console.log('ptSignature:', result.ptSignature?.substring(0, 50) + '...');
      console.log('url:', result.url);
    } else {
      console.log('\n❌ QR 코드 추출 실패');
    }
  } catch (error) {
    console.error('\n에러:', error.message);
  }
}

testQRCard();

