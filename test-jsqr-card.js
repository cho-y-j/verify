const fs = require('fs');
const path = require('path');

async function testJsqrCard() {
  console.log('=== jsQR 직접 테스트 ===\n');
  
  const imagePath = path.join(__dirname, '1_2.JPG');
  console.log('이미지 경로:', imagePath);
  
  try {
    // Jimp import
    const jimpModule = await import('jimp');
    const Jimp = jimpModule.Jimp || jimpModule.default?.Jimp || jimpModule.default;
    
    console.log('Jimp 모듈:', typeof Jimp);
    console.log('Jimp.read:', typeof Jimp?.read);
    
    // Jimp 객체 탐색
    if (!Jimp?.read) {
      console.log('Jimp 키들:', Object.keys(jimpModule).slice(0, 10));
      if (jimpModule.Jimp) {
        console.log('jimpModule.Jimp 키들:', Object.keys(jimpModule.Jimp).slice(0, 10));
      }
    }
    
    // 이미지 읽기 시도
    let image;
    if (Jimp?.read) {
      image = await Jimp.read(imagePath);
    } else if (jimpModule.Jimp?.read) {
      image = await jimpModule.Jimp.read(imagePath);
    } else {
      throw new Error('Jimp.read를 찾을 수 없습니다');
    }
    
    console.log('이미지 크기:', image.bitmap.width, 'x', image.bitmap.height);
    
    // jsQR import
    const jsQRModule = await import('jsqr');
    const jsQR = jsQRModule.default;
    
    console.log('jsQR:', typeof jsQR);
    
    // 전체 이미지에서 QR 코드 시도
    const width = image.bitmap.width;
    const height = image.bitmap.height;
    const imageData = new Uint8ClampedArray(width * height * 4);
    
    // bitmap 데이터 복사
    for (let i = 0; i < image.bitmap.data.length; i++) {
      imageData[i] = image.bitmap.data[i];
    }
    
    console.log('\njsQR로 QR 코드 검색 중...');
    const code = jsQR(imageData, width, height);
    
    if (code) {
      console.log('✅ QR 코드 발견!');
      console.log('데이터:', code.data);
    } else {
      console.log('❌ 전체 이미지에서 QR 코드 없음');
      
      // 우측 하단 영역 시도
      console.log('\n우측 하단 영역에서 시도...');
      const cropWidth = Math.floor(width * 0.4);
      const cropHeight = Math.floor(height * 0.4);
      const cropX = width - cropWidth;
      const cropY = height - cropHeight;
      
      const croppedImage = image.clone().crop({ x: cropX, y: cropY, w: cropWidth, h: cropHeight });
      const cWidth = croppedImage.bitmap.width;
      const cHeight = croppedImage.bitmap.height;
      console.log('자른 영역 크기:', cWidth, 'x', cHeight);
      
      const croppedData = new Uint8ClampedArray(cWidth * cHeight * 4);
      for (let i = 0; i < croppedImage.bitmap.data.length; i++) {
        croppedData[i] = croppedImage.bitmap.data[i];
      }
      
      const code2 = jsQR(croppedData, cWidth, cHeight);
      if (code2) {
        console.log('✅ 우측 하단에서 QR 코드 발견!');
        console.log('데이터:', code2.data);
      } else {
        console.log('❌ 우측 하단에서도 QR 코드 없음');
      }
    }
    
  } catch (error) {
    console.error('에러:', error.message);
    console.error(error.stack);
  }
}

testJsqrCard();

