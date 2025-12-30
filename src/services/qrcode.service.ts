import QrCode from 'qrcode-reader';
import jsQR from 'jsqr';
import { QRCodeData } from '../types/verification.types';
import { URL } from 'url';
import axios from 'axios';
import * as fs from 'fs';

// Jimp를 동적으로 import (ESM/CJS 호환성)
let JimpLib: any;
async function getJimp() {
  if (!JimpLib) {
    try {
      // ESM 방식 시도
      const jimpModule = await import('jimp');
      JimpLib = jimpModule.default || jimpModule;
      // Jimp.Jimp.read가 실제 함수
      if (JimpLib && JimpLib.Jimp && JimpLib.Jimp.read) {
        JimpLib = JimpLib.Jimp;
      }
    } catch (e) {
      // CJS 방식 시도
      const jimpRequire = require('jimp');
      JimpLib = jimpRequire.Jimp || jimpRequire;
    }
  }
  // Jimp.Jimp.read가 실제 함수인 경우
  if (JimpLib && !JimpLib.read && JimpLib.Jimp && JimpLib.Jimp.read) {
    JimpLib = JimpLib.Jimp;
  }
  return JimpLib;
}

/**
 * QR 코드 추출 서비스
 */
export class QRCodeService {
  private readonly googleVisionApiKey: string;
  private readonly googleVisionApiUrl = 'https://vision.googleapis.com/v1/images:annotate';

  constructor() {
    this.googleVisionApiKey = process.env.GOOGLE_CLOUD_VISION_API_KEY || '';
  }

  /**
   * 이미지에서 QR 코드 추출 (여러 방법 시도)
   */
  async extractQRCodeFromImage(imagePath: string): Promise<QRCodeData | null> {
    try {
      // 0. Google Vision API로 시도 (가장 정확함)
      if (this.googleVisionApiKey) {
        const visionResult = await this.tryGoogleVision(imagePath);
        if (visionResult) {
          console.log('✅ Google Vision API로 QR 코드 추출 성공');
          // ptSignature가 없으면 URL에서 가져오기
          const completeResult = await this.ensureCompletePtSignature(visionResult);
          if (completeResult) {
            return completeResult;
          }
        }
      }

      // 이미지 로드 및 전처리
      const Jimp = await getJimp();
      let image = await Jimp.read(imagePath);
      console.log(`이미지 크기: ${image.bitmap.width}x${image.bitmap.height}`);
      
      // 이미지 전처리: 크기 조정 (너무 크면 리사이즈, 하지만 QR 코드 손상 방지)
      // QR 코드는 최소 200x200 픽셀은 필요하므로 너무 작게 리사이즈하지 않음
      const maxSize = 3000; // 더 큰 크기 허용
      if (image.bitmap.width > maxSize || image.bitmap.height > maxSize) {
        console.log(`이미지 리사이즈: ${image.bitmap.width}x${image.bitmap.height} -> 최대 ${maxSize}px`);
        image = image.scaleToFit(maxSize, maxSize);
      }
      
      // 1. jsQR 시도 (더 강력함)
      const jsqrResult = await this.tryJsqr(image);
      if (jsqrResult) {
        console.log('✅ jsQR로 QR 코드 추출 성공');
        const complete = await this.ensureCompletePtSignature(jsqrResult);
        if (complete) return complete;
      }
      
      // 2. qrcode-reader 시도
      const qrReaderResult = await this.tryQrCodeReader(image);
      if (qrReaderResult) {
        console.log('✅ qrcode-reader로 QR 코드 추출 성공');
        const complete = await this.ensureCompletePtSignature(qrReaderResult);
        if (complete) return complete;
      }
      
      // 3. 이미지 전처리 후 재시도
      console.log('이미지 전처리 후 재시도...');
      const processedImage = await this.preprocessImage(image);
      
      const processedJsqrResult = await this.tryJsqr(processedImage);
      if (processedJsqrResult) {
        console.log('✅ 전처리 후 jsQR로 QR 코드 추출 성공');
        const complete = await this.ensureCompletePtSignature(processedJsqrResult);
        if (complete) return complete;
      }
      
      const processedQrReaderResult = await this.tryQrCodeReader(processedImage);
      if (processedQrReaderResult) {
        console.log('✅ 전처리 후 qrcode-reader로 QR 코드 추출 성공');
        const complete = await this.ensureCompletePtSignature(processedQrReaderResult);
        if (complete) return complete;
      }

      // 4. 이미지의 여러 영역에서 시도 (카드/인증서 형식 모두 지원)
      console.log('이미지의 여러 영역에서 QR 코드 검색...');
      const regions = [
        { name: '하단', region: this.extractBottomRegion(image, 0.4) },
        { name: '우측 하단', region: this.extractBottomRightRegion(image, 0.5) },
        { name: '좌측 하단', region: this.extractBottomLeftRegion(image, 0.5) },
        { name: '상단', region: this.extractTopRegion(image, 0.4) },
        { name: '중앙', region: this.extractCenterRegion(image, 0.5) },
        { name: '우측', region: this.extractRightRegion(image, 0.5) },
        { name: '좌측', region: this.extractLeftRegion(image, 0.5) }
      ];

      for (const { name, region } of regions) {
        console.log(`${name} 영역에서 QR 코드 검색 중...`);
        const jsqrResult = await this.tryJsqr(region);
        if (jsqrResult) {
          console.log(`✅ ${name} 영역에서 jsQR로 QR 코드 추출 성공`);
          const complete = await this.ensureCompletePtSignature(jsqrResult);
          if (complete) return complete;
        }
        const qrReaderResult = await this.tryQrCodeReader(region);
        if (qrReaderResult) {
          console.log(`✅ ${name} 영역에서 qrcode-reader로 QR 코드 추출 성공`);
          const complete = await this.ensureCompletePtSignature(qrReaderResult);
          if (complete) return complete;
        }
      }

      // 5. 여러 스케일로 시도
      console.log('여러 스케일로 재시도...');
      for (const scale of [0.5, 0.8, 1.2, 1.5, 2.0, 3.0]) {
        console.log(`스케일 ${scale}x로 시도 중...`);
        const scaledImage = image.clone().scale(scale);
        const scaledResult = await this.tryJsqr(scaledImage);
        if (scaledResult) {
          console.log(`✅ 스케일 ${scale}x로 QR 코드 추출 성공`);
          const complete = await this.ensureCompletePtSignature(scaledResult);
          if (complete) return complete;
        }
        const scaledQrReaderResult = await this.tryQrCodeReader(scaledImage);
        if (scaledQrReaderResult) {
          console.log(`✅ 스케일 ${scale}x로 qrcode-reader로 QR 코드 추출 성공`);
          const complete = await this.ensureCompletePtSignature(scaledQrReaderResult);
          if (complete) return complete;
        }
      }

      // 6. 더 강력한 전처리 후 재시도
      console.log('강력한 전처리 후 재시도...');
      const strongProcessed = await this.strongPreprocessImage(image);
      const strongJsqrResult = await this.tryJsqr(strongProcessed);
      if (strongJsqrResult) {
        console.log('✅ 강력한 전처리 후 jsQR로 QR 코드 추출 성공');
        const complete = await this.ensureCompletePtSignature(strongJsqrResult);
        if (complete) return complete;
      }
      const strongQrReaderResult = await this.tryQrCodeReader(strongProcessed);
      if (strongQrReaderResult) {
        console.log('✅ 강력한 전처리 후 qrcode-reader로 QR 코드 추출 성공');
        const complete = await this.ensureCompletePtSignature(strongQrReaderResult);
        if (complete) return complete;
      }
      
      console.error('❌ 모든 QR 코드 추출 방법 실패');
      return null;
    } catch (error) {
      console.error('QR 코드 추출 오류:', error);
      return null;
    }
  }

  /**
   * Google Vision API로 QR 코드 추출 시도
   */
  private async tryGoogleVision(imagePath: string): Promise<QRCodeData | null> {
    try {
      if (!this.googleVisionApiKey) {
        console.log('Google Vision API 키가 없어서 건너뜁니다.');
        return null;
      }

      const imageBuffer = fs.readFileSync(imagePath);
      const base64Image = imageBuffer.toString('base64');

      console.log('Google Vision API 호출 중...');
      const response = await axios.post(
        `${this.googleVisionApiUrl}?key=${this.googleVisionApiKey}`,
        {
          requests: [
            {
              image: {
                content: base64Image
              },
              features: [
                {
                  type: 'TEXT_DETECTION',
                  maxResults: 50
                },
                {
                  type: 'DOCUMENT_TEXT_DETECTION',
                  maxResults: 50
                }
              ]
            }
          ]
        },
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      const result = response.data.responses[0];
      console.log('Google Vision API 응답 받음');
      
      // TEXT_DETECTION에서 URL 찾기 (전체 텍스트에서)
      if (result.textAnnotations && result.textAnnotations.length > 0) {
        // 첫 번째는 전체 텍스트
        const fullText = result.textAnnotations[0].description || '';
        console.log('전체 텍스트 길이:', fullText.length);
        
        // URL 패턴 찾기 (더 넓은 범위)
        const urlPatterns = [
          /https?:\/\/[^\s\)]+/g,  // 기본 URL 패턴
          /k2b\.kosha\.or\.kr[^\s\)]*/g,  // KOSHA 도메인
          /[^\s]*q=[^\s&]+[^\s\)]*/g,  // q 파라미터 포함
          /[^\s]*ptSignature=[^\s&]+[^\s\)]*/g  // ptSignature 파라미터 포함
        ];

        for (const pattern of urlPatterns) {
          const matches = fullText.match(pattern);
          if (matches) {
            console.log('URL 패턴 매칭:', matches.length, '개');
            for (const match of matches) {
              // URL 완성 시도
              let url = match.trim();
              // URL이 완전하지 않으면 앞에 https:// 추가
              if (!url.startsWith('http://') && !url.startsWith('https://')) {
                if (url.includes('kosha.or.kr')) {
                  url = 'https://' + url;
                } else if (url.includes('q=') || url.includes('ptSignature=')) {
                  // 파라미터만 있는 경우, 도메인 추가
                  url = 'https://k2b.kosha.or.kr/?' + url.replace(/^\?/, '');
                }
              }
              
              console.log('URL 시도:', url.substring(0, 100));
              const qrData = this.extractFromURL(url);
              if (qrData) {
                console.log('✅ Google Vision API로 QR 코드 추출 성공');
                return qrData;
              }
            }
          }
        }

        // 개별 텍스트 어노테이션에서도 찾기
        for (let i = 1; i < result.textAnnotations.length; i++) {
          const annotation = result.textAnnotations[i];
          const text = annotation.description || '';
          const urlMatch = text.match(/https?:\/\/[^\s\)]+/g);
          if (urlMatch) {
            for (const url of urlMatch) {
              if (url.includes('kosha') || url.includes('q=') || url.includes('ptSignature=')) {
                console.log('개별 어노테이션에서 URL 발견:', url.substring(0, 100));
                const qrData = this.extractFromURL(url);
                if (qrData) {
                  console.log('✅ Google Vision API로 QR 코드 추출 성공 (개별 어노테이션)');
                  return qrData;
                }
              }
            }
          }
        }
      }

      // DOCUMENT_TEXT_DETECTION에서도 찾기
      if (result.fullTextAnnotation?.text) {
        const docText = result.fullTextAnnotation.text;
        const urlMatch = docText.match(/https?:\/\/[^\s\)]+/g);
        if (urlMatch) {
          for (const url of urlMatch) {
            if (url.includes('kosha') || url.includes('q=') || url.includes('ptSignature=')) {
              console.log('문서 텍스트에서 URL 발견:', url.substring(0, 100));
              const qrData = this.extractFromURL(url);
              if (qrData) {
                console.log('✅ Google Vision API로 QR 코드 추출 성공 (문서 텍스트)');
                return qrData;
              }
            }
          }
        }
      }

      console.log('Google Vision API에서 QR 코드를 찾지 못함');
      return null;
    } catch (error: any) {
      console.error('Google Vision API QR 추출 오류:', error.message);
      if (error.response) {
        console.error('응답 상태:', error.response.status);
        console.error('응답 데이터:', JSON.stringify(error.response.data).substring(0, 200));
      }
      return null;
    }
  }

  /**
   * jsQR로 QR 코드 추출 시도
   */
  private async tryJsqr(image: Jimp): Promise<QRCodeData | null> {
    try {
      // Jimp 이미지를 ImageData 형식으로 변환
      const width = image.bitmap.width;
      const height = image.bitmap.height;
      console.log(`jsQR 시도: 이미지 크기 ${width}x${height}`);
      
      // Jimp bitmap.data는 이미 RGBA 형식의 Buffer
      // 직접 복사하여 Uint8ClampedArray로 변환
      const imageData = new Uint8ClampedArray(image.bitmap.data.length);
      for (let i = 0; i < image.bitmap.data.length; i++) {
        imageData[i] = image.bitmap.data[i];
      }
      
      const code = jsQR(imageData, width, height, {
        inversionAttempts: 'dontInvert',
      });
      
      if (code && code.data) {
        console.log('jsQR로 데이터 발견:', code.data.substring(0, 100));
        return this.extractFromURL(code.data);
      }
      
      // 다른 옵션으로 재시도
      const code2 = jsQR(imageData, width, height, {
        inversionAttempts: 'attemptBoth',
      });
      
      if (code2 && code2.data) {
        console.log('jsQR (inversionAttempts)로 데이터 발견:', code2.data.substring(0, 100));
        return this.extractFromURL(code2.data);
      }
      
      return null;
    } catch (error: any) {
      console.error('jsQR 추출 오류:', error.message);
      return null;
    }
  }

  /**
   * qrcode-reader로 QR 코드 추출 시도
   */
  private async tryQrCodeReader(image: Jimp): Promise<QRCodeData | null> {
    try {
      const qr = new QrCode();
      
      return new Promise((resolve) => {
        qr.callback = (err: any, value: any) => {
          if (err) {
            resolve(null);
            return;
          }
          
          if (!value || !value.result) {
            resolve(null);
            return;
          }

          const qrData = this.extractFromURL(value.result);
          resolve(qrData);
        };
        
        qr.decode(image.bitmap);
      });
    } catch (error) {
      console.error('qrcode-reader 추출 오류:', error);
      return null;
    }
  }

  /**
   * 이미지 전처리 (대비 향상, 그레이스케일 등)
   */
  private async preprocessImage(image: Jimp): Promise<Jimp> {
    try {
      // 그레이스케일 변환
      let processed = image.clone().greyscale();
      
      // 대비 향상 (더 강하게)
      processed = processed.contrast(0.3);
      
      // 밝기 조정
      processed = processed.brightness(0.1);
      
      // 선명도 향상
      processed = processed.normalize();
      
      return processed;
    } catch (error) {
      console.error('이미지 전처리 오류:', error);
      return image;
    }
  }

  /**
   * 이미지의 하단 부분 추출 (QR 코드가 보통 있는 위치)
   */
  private extractBottomRegion(image: Jimp, heightRatio: number = 0.4): Jimp {
    try {
      const width = image.bitmap.width;
      const height = image.bitmap.height;
      const regionHeight = Math.floor(height * heightRatio);
      const y = height - regionHeight;
      
      return image.clone().crop(0, y, width, regionHeight);
    } catch (error) {
      console.error('하단 영역 추출 오류:', error);
      return image;
    }
  }

  /**
   * 이미지의 상단 부분 추출
   */
  private extractTopRegion(image: Jimp, heightRatio: number = 0.4): Jimp {
    try {
      const width = image.bitmap.width;
      const height = image.bitmap.height;
      const regionHeight = Math.floor(height * heightRatio);
      
      return image.clone().crop(0, 0, width, regionHeight);
    } catch (error) {
      console.error('상단 영역 추출 오류:', error);
      return image;
    }
  }

  /**
   * 이미지의 중앙 부분 추출
   */
  private extractCenterRegion(image: Jimp, sizeRatio: number = 0.5): Jimp {
    try {
      const width = image.bitmap.width;
      const height = image.bitmap.height;
      const regionWidth = Math.floor(width * sizeRatio);
      const regionHeight = Math.floor(height * sizeRatio);
      const x = Math.floor((width - regionWidth) / 2);
      const y = Math.floor((height - regionHeight) / 2);
      
      return image.clone().crop(x, y, regionWidth, regionHeight);
    } catch (error) {
      console.error('중앙 영역 추출 오류:', error);
      return image;
    }
  }

  /**
   * 이미지의 우측 부분 추출
   */
  private extractRightRegion(image: Jimp, widthRatio: number = 0.4): Jimp {
    try {
      const width = image.bitmap.width;
      const height = image.bitmap.height;
      const regionWidth = Math.floor(width * widthRatio);
      const x = width - regionWidth;
      
      return image.clone().crop(x, 0, regionWidth, height);
    } catch (error) {
      console.error('우측 영역 추출 오류:', error);
      return image;
    }
  }

  /**
   * 이미지의 좌측 부분 추출
   */
  private extractLeftRegion(image: Jimp, widthRatio: number = 0.4): Jimp {
    try {
      const width = image.bitmap.width;
      const height = image.bitmap.height;
      const regionWidth = Math.floor(width * widthRatio);
      
      return image.clone().crop(0, 0, regionWidth, height);
    } catch (error) {
      console.error('좌측 영역 추출 오류:', error);
      return image;
    }
  }

  /**
   * 이미지의 우측 하단 부분 추출 (카드 형식 이수증용)
   */
  private extractBottomRightRegion(image: Jimp, ratio: number = 0.5): Jimp {
    try {
      const width = image.bitmap.width;
      const height = image.bitmap.height;
      const regionWidth = Math.floor(width * ratio);
      const regionHeight = Math.floor(height * ratio);
      const x = width - regionWidth;
      const y = height - regionHeight;
      
      return image.clone().crop(x, y, regionWidth, regionHeight);
    } catch (error) {
      console.error('우측 하단 영역 추출 오류:', error);
      return image;
    }
  }

  /**
   * 이미지의 좌측 하단 부분 추출 (인증서 형식용)
   */
  private extractBottomLeftRegion(image: Jimp, ratio: number = 0.5): Jimp {
    try {
      const width = image.bitmap.width;
      const height = image.bitmap.height;
      const regionWidth = Math.floor(width * ratio);
      const regionHeight = Math.floor(height * ratio);
      const y = height - regionHeight;
      
      return image.clone().crop(0, y, regionWidth, regionHeight);
    } catch (error) {
      console.error('좌측 하단 영역 추출 오류:', error);
      return image;
    }
  }

  /**
   * 더 강력한 이미지 전처리
   */
  private async strongPreprocessImage(image: Jimp): Promise<Jimp> {
    try {
      // 그레이스케일 변환
      let processed = image.clone().greyscale();
      
      // 대비를 매우 강하게
      processed = processed.contrast(0.5);
      
      // 밝기 조정
      processed = processed.brightness(0.2);
      
      // 정규화
      processed = processed.normalize();
      
      // 이진화 시도 (임계값 적용)
      processed = processed.scan(0, 0, processed.bitmap.width, processed.bitmap.height, function (x, y, idx) {
        const red = this.bitmap.data[idx];
        const green = this.bitmap.data[idx + 1];
        const blue = this.bitmap.data[idx + 2];
        const gray = Math.round(0.299 * red + 0.587 * green + 0.114 * blue);
        const threshold = 128;
        const value = gray > threshold ? 255 : 0;
        this.bitmap.data[idx] = value;
        this.bitmap.data[idx + 1] = value;
        this.bitmap.data[idx + 2] = value;
      });
      
      return processed;
    } catch (error) {
      console.error('강력한 이미지 전처리 오류:', error);
      return image;
    }
  }

  /**
   * Base64 이미지에서 QR 코드 추출
   */
  async extractQRCodeFromBase64(base64Image: string): Promise<QRCodeData | null> {
    try {
      // Base64에서 데이터 부분만 추출
      const base64Data = base64Image.includes(',') 
        ? base64Image.split(',')[1] 
        : base64Image;
      
      const buffer = Buffer.from(base64Data, 'base64');
      const Jimp = await getJimp();
      const image = await Jimp.read(buffer);
      
      // 크기 조정
      let processedImage = image;
      if (image.bitmap.width > 2000 || image.bitmap.height > 2000) {
        processedImage = image.scaleToFit(2000, 2000);
      }
      
      // jsQR 시도
      const jsqrResult = await this.tryJsqr(processedImage);
      if (jsqrResult) {
        return jsqrResult;
      }
      
      // qrcode-reader 시도
      const qrReaderResult = await this.tryQrCodeReader(processedImage);
      if (qrReaderResult) {
        return qrReaderResult;
      }
      
      // 전처리 후 재시도
      const preprocessed = await this.preprocessImage(processedImage);
      const processedJsqrResult = await this.tryJsqr(preprocessed);
      if (processedJsqrResult) {
        return processedJsqrResult;
      }
      
      return null;
    } catch (error) {
      console.error('QR 코드 추출 오류:', error);
      return null;
    }
  }

  /**
   * URL에서 q와 ptSignature 파라미터 추출
   */
  extractFromURL(qrUrl: string): QRCodeData | null {
    try {
      // 한글 및 특수 문자 제거 (URL 끝에 붙은 한글 제거)
      let cleanUrl = qrUrl.trim();
      // URL 끝에 붙은 한글 문자 제거 (예: "http://k2b.kosha.or.kr를" -> "http://k2b.kosha.or.kr")
      cleanUrl = cleanUrl.replace(/[가-힣]+$/, '');
      // 공백 및 특수 문자 제거
      cleanUrl = cleanUrl.replace(/\s+[가-힣\s]*$/, '');
      
      // URL이 완전하지 않은 경우 처리
      let fullUrl = cleanUrl;
      if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
        fullUrl = 'https://' + cleanUrl;
      }
      
      // URL 파싱 시도
      let url: URL;
      try {
        url = new URL(fullUrl);
      } catch (e) {
        // URL이 완전하지 않으면 도메인만 추출해서 재시도
        const domainMatch = cleanUrl.match(/(https?:\/\/[^\/\s]+)/);
        if (domainMatch) {
          fullUrl = domainMatch[1];
          url = new URL(fullUrl);
        } else {
          throw e;
        }
      }
      
      const q = url.searchParams.get('q');
      const ptSignature = url.searchParams.get('ptSignature');

      if (q && ptSignature) {
        // 둘 다 있으면 바로 반환
        return {
          q: q,
          ptSignature: ptSignature,
          url: cleanUrl
        };
      }
      
      // URL에 파라미터가 없으면, 텍스트에서 직접 파라미터 찾기 시도
      const qMatch = cleanUrl.match(/[?&]q=([^&\s]+)/);
      const ptMatch = cleanUrl.match(/[?&]ptSignature=([^&\s]+)/);
      
      if (qMatch && ptMatch) {
        return {
          q: decodeURIComponent(qMatch[1]),
          ptSignature: decodeURIComponent(ptMatch[1]),
          url: cleanUrl
        };
      }
      
      // q만 있고 ptSignature가 없는 경우 - 나중에 fetchPtSignature로 가져올 수 있도록 q만 반환
      if (q || qMatch) {
        const qValue = q || (qMatch ? decodeURIComponent(qMatch[1]) : '');
        console.log('q만 있음, ptSignature는 URL 호출로 가져와야 함:', qValue.substring(0, 50) + '...');
        return {
          q: qValue,
          ptSignature: '', // 나중에 채워짐
          url: cleanUrl,
          needsFetch: true // ptSignature를 URL 호출로 가져와야 함
        } as QRCodeData & { needsFetch?: boolean };
      }
      
      console.error('QR URL에서 q 또는 ptSignature를 찾을 수 없습니다:', qrUrl);
      return null;
    } catch (error) {
      console.error('URL 파싱 오류:', error, 'URL:', qrUrl);
      return null;
    }
  }

  /**
   * k2b.kosha.or.kr URL에 접속하여 ptSignature 가져오기
   */
  async fetchPtSignature(qrUrl: string): Promise<QRCodeData | null> {
    try {
      console.log('ptSignature 가져오기 위해 URL 접속:', qrUrl);
      
      const response = await axios.get(qrUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Linux; Android 6.0; Nexus 5 Build/MRA58N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'
        },
        timeout: 10000
      });
      
      const html = response.data;
      
      // HTML에서 hidden input 필드 파싱
      const ptSigMatch = html.match(/name=["']ptSignature["'][^>]*value=["']([^"']+)["']/);
      const qMatch = html.match(/name=["']q["'][^>]*value=["']([^"']+)["']/);
      
      // 역순 패턴도 시도 (value가 name 앞에 올 수 있음)
      const ptSigMatch2 = html.match(/value=["']([^"']+)["'][^>]*name=["']ptSignature["']/);
      const qMatch2 = html.match(/value=["']([^"']+)["'][^>]*name=["']q["']/);
      
      const ptSignature = ptSigMatch?.[1] || ptSigMatch2?.[1];
      const q = qMatch?.[1] || qMatch2?.[1];
      
      if (q && ptSignature) {
        console.log('✅ ptSignature 가져오기 성공');
        console.log('q:', q.substring(0, 50) + '...');
        console.log('ptSignature:', ptSignature.substring(0, 50) + '...');
        return {
          q: q,
          ptSignature: ptSignature,
          url: qrUrl
        };
      }
      
      console.error('HTML에서 q 또는 ptSignature를 찾을 수 없습니다');
      return null;
    } catch (error: any) {
      console.error('ptSignature 가져오기 실패:', error.message);
      return null;
    }
  }

  /**
   * QR 코드 데이터가 완전한지 확인하고, ptSignature가 없으면 URL에서 가져오기
   */
  private async ensureCompletePtSignature(qrData: QRCodeData | null): Promise<QRCodeData | null> {
    if (!qrData) return null;
    
    // 이미 ptSignature가 있으면 그대로 반환
    if (qrData.ptSignature && qrData.ptSignature.length > 0) {
      return qrData;
    }
    
    // ptSignature가 없고 URL이 있으면 URL에서 가져오기
    if (qrData.url && qrData.q) {
      console.log('ptSignature가 없어서 URL에서 가져오기 시도...');
      const completeData = await this.fetchPtSignature(qrData.url);
      if (completeData) {
        return completeData;
      }
    }
    
    // 여전히 없으면 null 반환
    console.error('ptSignature를 가져올 수 없습니다.');
    return null;
  }

  /**
   * QR 코드 데이터 유효성 검증
   */
  validateQRData(qrData: QRCodeData): boolean {
    return !!(qrData.q && qrData.ptSignature && 
              qrData.q.length > 0 && qrData.ptSignature.length > 0);
  }
}

