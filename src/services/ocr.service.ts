import axios from 'axios';
import { ExtractedData } from '../types/verification.types';
import * as fs from 'fs';
import * as path from 'path';

/**
 * OCR 서비스
 * Google Vision API 사용
 */
export class OCRService {
  private readonly apiUrl = 'https://vision.googleapis.com/v1/images:annotate';

  constructor() {
    // API 키는 런타임에 확인 (dotenv 로딩 순서 이슈 방지)
  }

  private getApiKey(): string {
    const apiKey = process.env.GOOGLE_CLOUD_VISION_API_KEY || '';
    if (!apiKey) {
      console.warn('Google Vision API 키가 설정되지 않았습니다. 환경 변수: GOOGLE_CLOUD_VISION_API_KEY');
    }
    return apiKey;
  }

  /**
   * 이미지 파일에서 OCR 수행
   */
  async extractTextFromImage(imagePath: string): Promise<ExtractedData> {
    try {
      const apiKey = this.getApiKey();
      if (!apiKey) {
        throw new Error('Google Vision API 키가 설정되지 않았습니다.');
      }

      // 이미지를 Base64로 변환
      const imageBuffer = fs.readFileSync(imagePath);
      const base64Image = imageBuffer.toString('base64');

      // Google Vision API 호출
      const response = await axios.post(
        `${this.apiUrl}?key=${apiKey}`,
        {
          requests: [
            {
              image: {
                content: base64Image
              },
              features: [
                {
                  type: 'TEXT_DETECTION',
                  maxResults: 10
                }
              ],
              imageContext: {
                languageHints: ['ko', 'en'] // 한국어, 영어
              }
            }
          ]
        },
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      // 텍스트 추출
      const textAnnotations = response.data.responses[0]?.textAnnotations;
      if (!textAnnotations || textAnnotations.length === 0) {
        return {};
      }

      // 전체 텍스트
      const fullText = textAnnotations[0].description || '';

      // 구조화된 데이터 추출
      return this.parseText(fullText);
    } catch (error: any) {
      console.error('OCR 처리 오류:', error);
      throw new Error(`OCR 처리 실패: ${error.message}`);
    }
  }

  /**
   * Base64 이미지에서 OCR 수행
   */
  async extractTextFromBase64(base64Image: string): Promise<ExtractedData> {
    try {
      const apiKey = this.getApiKey();
      if (!apiKey) {
        throw new Error('Google Vision API 키가 설정되지 않았습니다.');
      }

      // Base64에서 데이터 부분만 추출 (data:image/jpeg;base64, 제거)
      const base64Data = base64Image.includes(',') 
        ? base64Image.split(',')[1] 
        : base64Image;

      // Google Vision API 호출
      const response = await axios.post(
        `${this.apiUrl}?key=${apiKey}`,
        {
          requests: [
            {
              image: {
                content: base64Data
              },
              features: [
                {
                  type: 'TEXT_DETECTION',
                  maxResults: 10
                }
              ],
              imageContext: {
                languageHints: ['ko', 'en']
              }
            }
          ]
        },
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      const textAnnotations = response.data.responses[0]?.textAnnotations;
      if (!textAnnotations || textAnnotations.length === 0) {
        return {};
      }

      const fullText = textAnnotations[0].description || '';
      return this.parseText(fullText);
    } catch (error: any) {
      console.error('OCR 처리 오류:', error);
      throw new Error(`OCR 처리 실패: ${error.message}`);
    }
  }

  /**
   * 추출된 텍스트를 구조화된 데이터로 파싱
   */
  private parseText(text: string): ExtractedData {
    const data: ExtractedData = {};

    // 이름 추출 ("이름", "이 름", "Name" 등 - 카드/인증서 형식 모두 지원)
    const namePatterns = [
      /(?:이\s*름|이름|Name)[\s:：]+([가-힣]{2,5})/i,  // 한글 이름 2-5자
      /(?:이\s*름|이름|Name)[\s:：]*([가-힣A-Za-z\s]+)/i
    ];
    for (const pattern of namePatterns) {
      const nameMatch = text.match(pattern);
      if (nameMatch) {
        data.name = nameMatch[1].trim().split(/[\n\s]/)[0];  // 첫 단어만
        break;
      }
    }

    // 등록번호 추출
    const regMatch = text.match(/(?:등록번호|Registration Number|등록)[\s:：]*([0-9-]+)/i);
    if (regMatch) {
      data.registrationNumber = regMatch[1].trim();
    }

    // 생년월일 추출 (여러 형식 지원: "1988.12.14", "2002년07월06일" 등)
    const birthPatterns = [
      /(?:생년월일|Date of Birth|생년)[\s:：]*(\d{4}년\d{2}월\d{2}일)/i,  // 2002년07월06일
      /(?:생년월일|Date of Birth|생년)[\s:：]*(\d{4}\.\d{2}\.\d{2})/i,    // 1988.12.14
      /(?:생년월일|Date of Birth|생년)[\s:：]*([0-9.년월일]+)/i
    ];
    for (const pattern of birthPatterns) {
      const birthMatch = text.match(pattern);
      if (birthMatch) {
        // 날짜 형식 정규화 (년/월/일 -> .)
        let birthDate = birthMatch[1].trim();
        birthDate = birthDate.replace(/년|월/g, '.').replace(/일/g, '');
        data.birthDate = birthDate;
        break;
      }
    }

    // 이수일자 추출 (여러 형식 지원)
    const completionPatterns = [
      /(?:이수일자|Completion Date|이수)[\s:：]*(\d{4}\.\d{2}\.\d{2})/i,
      /(?:이수일자|Completion Date|이수)[\s:：]*(\d{4}년\d{2}월\d{2}일)/i,
      /(?:이수일자|Completion Date|이수)[\s:：]*([0-9.년월일]+)/i
    ];
    for (const pattern of completionPatterns) {
      const completionMatch = text.match(pattern);
      if (completionMatch) {
        let completionDate = completionMatch[1].trim();
        completionDate = completionDate.replace(/년|월/g, '.').replace(/일/g, '');
        data.completionDate = completionDate;
        break;
      }
    }

    // 교육기관 추출
    const institutionPatterns = [
      /(?:교육실시기관|Training Institution)[\s:：]*([가-힣A-Za-z0-9()]+)/i,
      /\(주\)([가-힣]+)/,  // "(주)건설산업안전보건교육센터" 형식
    ];
    for (const pattern of institutionPatterns) {
      const institutionMatch = text.match(pattern);
      if (institutionMatch) {
        data.institution = institutionMatch[0].trim().split('\n')[0];  // 첫 줄만
        break;
      }
    }

    // 원본 텍스트도 저장 (디버깅용)
    data.rawText = text;

    return data;
  }
}
