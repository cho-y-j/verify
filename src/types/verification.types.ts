/**
 * 검증 서비스 타입 정의
 */

// 문서 타입
export type DocumentType = 
  | 'KOSHA_CERTIFICATE'      // 건설업 기초안전보건교육 이수증
  | 'DRIVER_LICENSE'         // 운전면허증
  | 'GOVERNMENT_API_1'       // 정부 API 1
  | 'GOVERNMENT_API_2';      // 정부 API 2

// QR 코드 데이터
export interface QRCodeData {
  q: string;
  ptSignature: string;
  url?: string;  // 전체 URL (선택)
}

// OCR로 추출한 데이터
export interface ExtractedData {
  name?: string;              // 이름
  registrationNumber?: string; // 등록번호
  birthDate?: string;         // 생년월일
  completionDate?: string;     // 이수일자
  institution?: string;        // 교육기관
  [key: string]: any;          // 기타 필드
}

// 검증 요청
export interface VerificationRequest {
  documentType: DocumentType;
  image?: string;              // Base64 이미지 또는 파일 경로
  qrData?: QRCodeData;         // QR 코드 데이터 (이미 추출된 경우)
  extractedData?: ExtractedData; // OCR 데이터 (이미 추출된 경우)
  documentId?: string;         // 문서 ID (지속적 검증용)
}

// 원본 데이터 (API에서 받은 데이터)
export interface OriginalData {
  name?: string;
  registrationNumber?: string;
  birthDate?: string;
  completionDate?: string;
  institution?: string;
  [key: string]: any;
}

// 필드별 일치 여부
export interface MatchDetails {
  name?: boolean;
  registrationNumber?: boolean;
  birthDate?: boolean;
  completionDate?: boolean;
  institution?: boolean;
  [key: string]: boolean | undefined;
}

// 검증 결과
export interface VerificationResult {
  isValid: boolean;
  documentType: DocumentType;
  matchDetails: MatchDetails;
  extractedData?: ExtractedData;
  originalData?: OriginalData;
  verifiedAt: Date;
  message?: string;
  error?: string;
}

// 지속적 검증 스케줄 설정
export interface VerificationSchedule {
  type: 'daily' | 'weekly' | 'monthly' | 'custom';
  interval?: number;           // 일 단위 (custom 타입일 때)
  expiryDate?: string;         // 만료일
  alertDays?: number[];        // 만료 전 알림일 [30, 7, 1]
}

// 검증 작업
export interface VerificationJob {
  id: string;
  documentId: string;
  documentType: DocumentType;
  verificationData: VerificationRequest;
  schedule?: VerificationSchedule;
  status: 'active' | 'paused' | 'expired';
  lastVerifiedAt?: Date;
  nextVerificationAt?: Date;
  expiryDate?: Date;
  createdAt: Date;
}

// 검증 이력
export interface VerificationHistory {
  id: string;
  jobId: string;
  verificationResult: VerificationResult;
  verifiedAt: Date;
}




