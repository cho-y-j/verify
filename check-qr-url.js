require('dotenv').config();
const axios = require('axios');

async function checkQRUrl() {
  const qrUrl = 'http://k2b.kosha.or.kr/hse/qr.do?q=E91B30DEE6C82E6756A1D33A75482F8A3A48833A9C4FC2EA644E6D59B3849444';
  
  try {
    console.log('QR 코드 URL 확인:', qrUrl);
    console.log();
    
    const response = await axios.get(qrUrl, {
      maxRedirects: 5,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Linux; Android 6.0; Nexus 5 Build/MRA58N) AppleWebKit/537.36'
      }
    });
    
    const html = response.data;
    console.log('응답 상태:', response.status);
    console.log('ptSignature 포함 여부:', html.includes('ptSignature'));
    
    // ptSignature 찾기
    const ptMatch = html.match(/ptSignature["\']?\s*[:=]\s*["\']?([^"\'&\s]+)/);
    if (ptMatch) {
      console.log('ptSignature 발견:', ptMatch[1]);
    }
    
    // portal-edu.kosha.or.kr 리디렉트 링크 찾기
    const portalMatch = html.match(/portal-edu\.kosha\.or\.kr[^"\'>\s]*/g);
    if (portalMatch) {
      console.log('포털 링크 발견:', portalMatch);
    }
    
    // 전체 URL 패턴 찾기
    const urlMatches = html.match(/https?:\/\/[^\s"\'<>]+q=[^\s"\'<>]+/g);
    if (urlMatches) {
      console.log('q 파라미터 포함 URL 발견:', urlMatches);
    }
    
    console.log('\n=== HTML 처음 3000자 ===');
    console.log(html.substring(0, 3000));
    
  } catch (error) {
    console.error('에러:', error.message);
    if (error.response) {
      console.log('응답 상태:', error.response.status);
    }
  }
}

checkQRUrl();

