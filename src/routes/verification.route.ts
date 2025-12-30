import express, { Request, Response } from 'express';
import multer from 'multer';
import { VerificationService } from '../services/verification.service';
import { QRCodeService } from '../services/qrcode.service';
import { OCRService } from '../services/ocr.service';
import { VerificationRequest, VerificationResult } from '../types/verification.types';
import * as fs from 'fs';
import * as path from 'path';

const router = express.Router();
const verificationService = new VerificationService();
const qrCodeService = new QRCodeService();
const ocrService = new OCRService();

// Multer 설정 (파일 업로드)
const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760') // 10MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = (process.env.ALLOWED_FILE_TYPES || 'jpg,jpeg,png,pdf').split(',');
    const ext = file.originalname.split('.').pop()?.toLowerCase();
    if (ext && allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error(`허용되지 않는 파일 형식입니다. 허용 형식: ${allowedTypes.join(', ')}`));
    }
  }
});

/**
 * POST /api/verify/kosha
 * KOSHA 교육이수증 검증
 */
router.post('/kosha', async (req: Request, res: Response) => {
  try {
    const { qrData, extractedData } = req.body;

    // 필수 파라미터 검증
    if (!qrData || !qrData.q || !qrData.ptSignature) {
      return res.status(400).json({
        error: 'QR 코드 데이터가 필요합니다. (q, ptSignature)'
      });
    }

    if (!extractedData) {
      return res.status(400).json({
        error: 'OCR로 추출한 데이터가 필요합니다.'
      });
    }

    // QR 데이터 유효성 검증
    if (!qrCodeService.validateQRData(qrData)) {
      return res.status(400).json({
        error: 'QR 코드 데이터가 유효하지 않습니다.'
      });
    }

    // 검증 수행
    const result = await verificationService.verifyKoshaCertificate(
      extractedData,
      qrData
    );

    res.json(result);
  } catch (error: any) {
    console.error('KOSHA 검증 오류:', error);
    res.status(500).json({
      error: '검증 중 오류가 발생했습니다.',
      message: error.message
    });
  }
});

/**
 * POST /api/verify/kosha/extract
 * 이미지 업로드 + OCR + QR 추출만 (검증 전 미리보기)
 */
router.post('/kosha/extract', (req: Request, res: Response, next: any) => {
  upload.single('image')(req, res, (err: any) => {
    if (err) {
      console.error('파일 업로드 오류:', err);
      return res.status(400).json({
        error: '파일 업로드 실패',
        message: err.message || '파일을 업로드할 수 없습니다.'
      });
    }
    next();
  });
}, async (req: Request, res: Response) => {
  let filePath: string | null = null;
  
  try {
    if (!req.file) {
      return res.status(400).json({
        error: '이미지 파일이 필요합니다.'
      });
    }

    filePath = req.file.path;
    console.log('추출용 파일 업로드:', req.file.originalname);

    // 1. QR 코드 추출
    console.log('QR 코드 추출 시작...');
    const qrData = await qrCodeService.extractQRCodeFromImage(filePath);
    
    if (!qrData) {
      if (filePath && fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      return res.status(400).json({
        error: 'QR 코드를 찾을 수 없습니다.',
        message: '이미지에서 QR 코드를 추출할 수 없습니다.'
      });
    }

    console.log('QR 코드 추출 성공');

    // 2. OCR 처리
    console.log('OCR 처리 시작...');
    let extractedData;
    try {
      extractedData = await ocrService.extractTextFromImage(filePath);
      console.log('OCR 처리 완료');
    } catch (ocrError: any) {
      if (filePath && fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      return res.status(400).json({
        error: 'OCR 처리 실패',
        message: ocrError.message
      });
    }

    // 파일 정리
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // 추출된 데이터 반환 (검증 없이)
    res.json({
      success: true,
      extractedData: {
        name: extractedData.name?.replace(/\n.*$/, '').trim() || '',  // 줄바꿈 이후 텍스트 제거
        birthDate: extractedData.birthDate || '',
        registrationNumber: extractedData.registrationNumber || '',
        completionDate: extractedData.completionDate || '',
        institution: extractedData.institution?.split('\n')[0].trim() || ''  // 첫 줄만
      },
      qrData: {
        q: qrData.q,
        ptSignature: qrData.ptSignature,
        url: qrData.url
      }
    });
  } catch (error: any) {
    console.error('데이터 추출 오류:', error);
    
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    res.status(500).json({
      error: '데이터 추출 중 오류가 발생했습니다.',
      message: error.message
    });
  }
});

/**
 * POST /api/verify/kosha/upload
 * 이미지 업로드 + OCR + QR 추출 + 검증 (통합)
 */
router.post('/kosha/upload', (req: Request, res: Response, next: any) => {
  upload.single('image')(req, res, (err: any) => {
    if (err) {
      console.error('파일 업로드 오류:', err);
      console.error('에러 타입:', err.code);
      console.error('에러 메시지:', err.message);
      const errorResponse = {
        error: '파일 업로드 실패',
        message: err.message || '파일을 업로드할 수 없습니다. 파일 형식과 크기를 확인해주세요.',
        code: err.code
      };
      console.error('반환할 에러 응답:', JSON.stringify(errorResponse, null, 2));
      return res.status(400).json(errorResponse);
    }
    next();
  });
}, async (req: Request, res: Response) => {
  let filePath: string | null = null;
  
  try {
    if (!req.file) {
      return res.status(400).json({
        error: '이미지 파일이 필요합니다.',
        message: '파일이 업로드되지 않았습니다. 이미지 파일을 선택해주세요.'
      });
    }

    filePath = req.file.path;
    console.log('업로드된 파일:', req.file.originalname, '크기:', req.file.size, '경로:', filePath);

    // 1. QR 코드 추출
    console.log('QR 코드 추출 시작...');
    console.log('파일 경로:', filePath);
    console.log('파일 존재 여부:', fs.existsSync(filePath));
    
    let qrData;
    try {
      qrData = await qrCodeService.extractQRCodeFromImage(filePath);
      console.log('QR 코드 추출 결과:', qrData ? '성공' : '실패');
      if (qrData) {
        console.log('QR 데이터:', {
          hasQ: !!qrData.q,
          hasPtSignature: !!qrData.ptSignature,
          url: qrData.url?.substring(0, 100) + '...'
        });
      }
    } catch (qrError: any) {
      console.error('QR 코드 추출 중 예외 발생:', qrError);
      console.error('에러 스택:', qrError.stack);
      // 파일 정리
      if (filePath && fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      return res.status(400).json({
        error: 'QR 코드 추출 중 오류 발생',
        message: qrError.message || 'QR 코드를 추출하는 중 오류가 발생했습니다.'
      });
    }
    
    if (!qrData) {
      // 파일 정리
      if (filePath && fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      return res.status(400).json({
        error: 'QR 코드를 찾을 수 없습니다.',
        message: '이미지에서 QR 코드를 추출할 수 없습니다. 이미지에 QR 코드가 명확하게 포함되어 있는지 확인해주세요.'
      });
    }

    console.log('QR 코드 추출 성공:', qrData.q ? 'q 파라미터 있음' : 'q 파라미터 없음');

    // 2. OCR 처리
    console.log('OCR 처리 시작...');
    let extractedData;
    try {
      extractedData = await ocrService.extractTextFromImage(filePath);
      console.log('OCR 처리 완료:', extractedData);
    } catch (ocrError: any) {
      // 파일 정리
      if (filePath && fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      return res.status(400).json({
        error: 'OCR 처리 실패',
        message: ocrError.message || '이미지에서 텍스트를 추출할 수 없습니다.'
      });
    }

    // 3. 검증 수행
    console.log('검증 수행 시작...');
    const result = await verificationService.verifyKoshaCertificate(
      extractedData,
      qrData
    );

    // 파일 정리
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    console.log('검증 완료:', result.isValid ? '성공' : '실패');
    res.json(result);
  } catch (error: any) {
    console.error('통합 검증 오류:', error);
    console.error('에러 스택:', error.stack);
    
    // 파일 정리
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    
    // 에러 타입에 따라 상태 코드 결정
    const statusCode = error.message?.includes('API 키') || error.message?.includes('OCR') ? 400 : 500;
    
    res.status(statusCode).json({
      error: '검증 중 오류가 발생했습니다.',
      message: error.message || '알 수 없는 오류가 발생했습니다.',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

/**
 * GET /api/verify/health
 * 헬스 체크
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'verification-service',
    timestamp: new Date().toISOString()
  });
});

/**
 * GET /api/verify/db/check
 * 데이터베이스 연결 확인
 */
router.get('/db/check', async (req: Request, res: Response) => {
  try {
    const { DatabaseService } = await import('../services/database.service');
    const dbService = new DatabaseService();
    
    let connectionOk = false;
    let tablesOk = false;
    let errorMessage = '';
    
    try {
      connectionOk = await dbService.testConnection();
      if (connectionOk) {
        tablesOk = await dbService.checkTables();
      }
    } catch (error: any) {
      errorMessage = error.message || String(error);
      console.error('데이터베이스 연결 오류:', errorMessage);
    }
    
    await dbService.close();
    
    res.json({
      status: connectionOk && tablesOk ? 'ok' : 'error',
      database: {
        connected: connectionOk,
        tables: {
          verify_verification_jobs: tablesOk,
          verify_verification_history: tablesOk,
          verify_verification_alerts: tablesOk
        },
        error: errorMessage || undefined
      },
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    res.status(500).json({
      status: 'error',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

export default router;

