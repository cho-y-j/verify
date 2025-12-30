import axios from 'axios';
import { QRCodeData, OriginalData, VerificationResult } from '../types/verification.types';

/**
 * KOSHA API 서비스
 */
export class KoshaService {
  private readonly baseUrl = process.env.KOSHA_API_BASE_URL || 'https://portal-edu.kosha.or.kr';
  private readonly endpoint = process.env.KOSHA_API_ENDPOINT || '/api/portal24/bizG/p/GSECH03001/selectTrneInfo';

  /**
   * KOSHA API 호출하여 원본 데이터 가져오기
   */
  async getOriginalData(qrData: QRCodeData): Promise<OriginalData> {
    try {
      const url = `${this.baseUrl}${this.endpoint}`;
      
      // JSON 형식으로 요청 (브라우저 네트워크 탭 확인 결과)
      const requestBody = {
        q: qrData.q,
        ptSignature: qrData.ptSignature // URL 인코딩된 상태로 전송
      };
      
      const response = await axios.post(
        url,
        requestBody,
        {
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json, text/plain, */*',
            'Accept-Language': 'ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7',
            'User-Agent': 'Mozilla/5.0 (Linux; Android 6.0; Nexus 5 Build/MRA58N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
            'Origin': this.baseUrl,
            'Referer': qrData.url || `${this.baseUrl}/qr-report?ptSignature=${encodeURIComponent(qrData.ptSignature)}&q=${qrData.q}`,
            'Sec-Fetch-Dest': 'empty',
            'Sec-Fetch-Mode': 'cors',
            'Sec-Fetch-Site': 'same-origin'
          },
          timeout: 10000
        }
      );

      if (response.status !== 200) {
        throw new Error(`KOSHA API 호출 실패: ${response.status}`);
      }

      const data = response.data;

      // 응답 구조 파싱
      if (data.result === 'success' && data.payload?.trneInfo) {
        const trneInfo = data.payload.trneInfo;
        
        return {
          name: trneInfo.trneFlnm,                    // 성명
          registrationNumber: trneInfo.ctcmtRegNo,     // 등록번호
          birthDate: this.formatBirthDate(trneInfo.trneBrdt), // 생년월일
          phoneNumber: trneInfo.trneMblTelno,         // 휴대폰 번호
          photoFileNo: trneInfo.photoAtcflNo,         // 사진 파일 번호
          fileSeq: trneInfo.fileSeq
        };
      }

      throw new Error('KOSHA API 응답 형식이 올바르지 않습니다.');
    } catch (error: any) {
      if (axios.isAxiosError(error)) {
        throw new Error(`KOSHA API 호출 오류: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * 생년월일 형식 변환 (YYYYMMDD → YYYY.MM.DD)
   */
  private formatBirthDate(dateStr: string): string {
    if (!dateStr || dateStr.length !== 8) {
      return dateStr;
    }
    return `${dateStr.substring(0, 4)}.${dateStr.substring(4, 6)}.${dateStr.substring(6, 8)}`;
  }

  /**
   * 생년월일 비교 (다양한 형식 지원)
   */
  compareBirthDate(extracted: string, original: string): boolean {
    // 공백 제거 및 형식 정규화
    const normalize = (date: string) => {
      return date.replace(/[.\s-]/g, '').trim();
    };

    const normalizedExtracted = normalize(extracted);
    const normalizedOriginal = normalize(original);

    return normalizedExtracted === normalizedOriginal;
  }
}

