import { 
  VerificationRequest, 
  VerificationResult, 
  ExtractedData, 
  OriginalData,
  MatchDetails 
} from '../types/verification.types';
import { KoshaService } from './kosha.service';

/**
 * 검증 서비스 (통합)
 */
export class VerificationService {
  private koshaService: KoshaService;

  constructor() {
    this.koshaService = new KoshaService();
  }

  /**
   * KOSHA 교육이수증 검증
   */
  async verifyKoshaCertificate(
    extractedData: ExtractedData,
    qrData: { q: string; ptSignature: string }
  ): Promise<VerificationResult> {
    try {
      // 1. 원본 데이터 가져오기
      const originalData = await this.koshaService.getOriginalData(qrData);

      // 2. 데이터 비교
      const matchDetails = this.compareData(extractedData, originalData);

      // 3. 검증 결과 생성
      const isValid = this.isAllFieldsMatch(matchDetails);

      return {
        isValid,
        documentType: 'KOSHA_CERTIFICATE',
        matchDetails,
        extractedData,
        originalData,
        verifiedAt: new Date(),
        message: isValid ? '검증 완료: 모든 정보가 일치합니다.' : '검증 실패: 정보가 일치하지 않습니다.'
      };
    } catch (error: any) {
      return {
        isValid: false,
        documentType: 'KOSHA_CERTIFICATE',
        matchDetails: {},
        extractedData,
        verifiedAt: new Date(),
        error: error.message || '검증 중 오류가 발생했습니다.'
      };
    }
  }

  /**
   * 데이터 비교
   */
  private compareData(extracted: ExtractedData, original: OriginalData): MatchDetails {
    const details: MatchDetails = {};

    // 이름 비교
    if (extracted.name && original.name) {
      details.name = this.normalizeString(extracted.name) === this.normalizeString(original.name);
    }

    // 등록번호 비교
    if (extracted.registrationNumber && original.registrationNumber) {
      details.registrationNumber = 
        this.normalizeString(extracted.registrationNumber) === 
        this.normalizeString(original.registrationNumber);
    }

    // 생년월일 비교 (형식 변환 고려)
    if (extracted.birthDate && original.birthDate) {
      details.birthDate = this.koshaService.compareBirthDate(
        extracted.birthDate,
        original.birthDate
      );
    }

    // 교육일자 비교
    if (extracted.completionDate && original.completionDate) {
      details.completionDate = 
        this.normalizeString(extracted.completionDate) === 
        this.normalizeString(original.completionDate);
    }

    // 기관명 비교
    if (extracted.institution && original.institution) {
      details.institution = 
        this.normalizeString(extracted.institution) === 
        this.normalizeString(original.institution);
    }

    return details;
  }

  /**
   * 문자열 정규화 (공백 제거, 대소문자 통일)
   */
  private normalizeString(str: string): string {
    return str.trim().replace(/\s+/g, ' ');
  }

  /**
   * 모든 필드가 일치하는지 확인
   */
  private isAllFieldsMatch(matchDetails: MatchDetails): boolean {
    const values = Object.values(matchDetails);
    if (values.length === 0) return false;
    return values.every(match => match === true);
  }
}




