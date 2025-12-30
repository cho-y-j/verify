require('dotenv').config();
const axios = require('axios');
const fs = require('fs');
const path = require('path');

async function testVisionCard() {
  const apiKey = process.env.GOOGLE_CLOUD_VISION_API_KEY;
  const imagePath = path.join(__dirname, '1_2.JPG');
  
  console.log('=== 카드 형식 Google Vision API 테스트 ===\n');
  console.log('API 키 존재:', !!apiKey);
  console.log('이미지 경로:', imagePath);
  
  const imageBuffer = fs.readFileSync(imagePath);
  const base64Image = imageBuffer.toString('base64');
  
  try {
    const response = await axios.post(
      `https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`,
      {
        requests: [{
          image: { content: base64Image },
          features: [
            { type: 'TEXT_DETECTION', maxResults: 50 },
            { type: 'DOCUMENT_TEXT_DETECTION', maxResults: 1 }
          ]
        }]
      }
    );
    
    const result = response.data.responses[0];
    const fullText = result.textAnnotations?.[0]?.description || '';
    
    console.log('\n=== 추출된 텍스트 ===');
    console.log(fullText);
    
    console.log('\n=== URL 검색 ===');
    const urlMatches = fullText.match(/https?:\/\/[^\s]+/g);
    if (urlMatches) {
      console.log('URL 발견:', urlMatches);
    } else {
      console.log('URL 없음');
    }
    
    // kosha 관련 텍스트 찾기
    console.log('\n=== kosha 관련 텍스트 ===');
    const lines = fullText.split('\n');
    for (const line of lines) {
      if (line.toLowerCase().includes('kosha') || line.includes('k2b')) {
        console.log('발견:', line);
      }
    }
    
  } catch (error) {
    console.error('에러:', error.response?.data || error.message);
  }
}

testVisionCard();

