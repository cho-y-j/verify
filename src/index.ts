// 환경 변수를 먼저 로드 (서비스 import 전에)
import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import verificationRouter from './routes/verification.route';

const app = express();
const PORT = process.env.PORT || 3000;

// 미들웨어
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS 설정
import cors from 'cors';
const allowedOrigins = process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000'];
app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));

// Favicon 핸들러 (404 에러 방지)
app.get('/favicon.ico', (req, res) => {
  res.status(204).end();
});

// 라우터
app.use('/api/verify', verificationRouter);

// 루트 경로 - HTML 페이지 제공
app.get('/', (req, res) => {
  res.send(`
<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>KOSHA 교육이수증 검증 서비스</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
            min-height: 100vh;
            display: flex;
            justify-content: center;
            align-items: center;
            padding: 20px;
        }
        .container {
            background: rgba(255, 255, 255, 0.95);
            border-radius: 24px;
            box-shadow: 0 25px 80px rgba(0, 0, 0, 0.4);
            max-width: 700px;
            width: 100%;
            padding: 40px;
        }
        h1 { color: #1a1a2e; margin-bottom: 8px; font-size: 26px; text-align: center; }
        .subtitle { color: #666; text-align: center; margin-bottom: 30px; font-size: 14px; }
        
        .step-indicator {
            display: flex;
            justify-content: center;
            margin-bottom: 30px;
            gap: 20px;
        }
        .step {
            display: flex;
            align-items: center;
            gap: 8px;
            color: #999;
            font-size: 14px;
        }
        .step.active { color: #e94560; font-weight: 600; }
        .step.completed { color: #4caf50; }
        .step-num {
            width: 28px;
            height: 28px;
            border-radius: 50%;
            background: #ddd;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 600;
            font-size: 13px;
        }
        .step.active .step-num { background: #e94560; color: white; }
        .step.completed .step-num { background: #4caf50; color: white; }
        
        .upload-area {
            border: 3px dashed #e94560;
            border-radius: 16px;
            padding: 40px;
            text-align: center;
            background: #fef5f7;
            transition: all 0.3s;
            cursor: pointer;
        }
        .upload-area:hover { border-color: #d63851; background: #fdeef1; }
        .upload-area.dragover { border-color: #d63851; background: #fce4e8; }
        .upload-area.has-preview { padding: 20px; }
        .upload-icon { font-size: 48px; margin-bottom: 15px; }
        .upload-text { color: #e94560; font-size: 16px; font-weight: 600; margin-bottom: 8px; }
        .upload-hint { color: #999; font-size: 12px; }
        input[type="file"] { display: none; }
        
        .image-preview {
            max-width: 100%;
            max-height: 300px;
            border-radius: 12px;
            margin-bottom: 15px;
            box-shadow: 0 4px 15px rgba(0,0,0,0.1);
        }
        
        .btn {
            width: 100%;
            padding: 16px;
            background: linear-gradient(135deg, #e94560 0%, #d63851 100%);
            color: white;
            border: none;
            border-radius: 12px;
            font-size: 16px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.3s;
            margin-top: 20px;
        }
        .btn:hover { transform: translateY(-2px); box-shadow: 0 10px 25px rgba(233, 69, 96, 0.4); }
        .btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
        .btn-secondary {
            background: linear-gradient(135deg, #6c757d 0%, #5a6268 100%);
        }
        .btn-secondary:hover { box-shadow: 0 10px 25px rgba(108, 117, 125, 0.4); }
        
        .file-info {
            margin-top: 15px;
            padding: 12px;
            background: #fef5f7;
            border-radius: 10px;
            font-size: 14px;
            color: #e94560;
            border: 1px solid #f8d7da;
            text-align: center;
        }
        
        .extracted-data {
            margin-top: 25px;
            padding: 20px;
            background: #f8f9fa;
            border-radius: 12px;
            border: 1px solid #dee2e6;
            display: none;
        }
        .extracted-data.show { display: block; }
        .extracted-data h3 { color: #1a1a2e; margin-bottom: 8px; font-size: 16px; }
        .extracted-data .edit-hint { color: #888; font-size: 12px; margin-bottom: 15px; }
        
        .data-row {
            display: flex;
            align-items: center;
            padding: 8px 0;
            border-bottom: 1px solid #e9ecef;
            gap: 15px;
        }
        .data-row:last-of-type { border-bottom: none; }
        .data-label { 
            color: #666; 
            font-size: 14px; 
            min-width: 80px;
            flex-shrink: 0;
        }
        .data-input {
            flex: 1;
            padding: 10px 14px;
            border: 2px solid #dee2e6;
            border-radius: 8px;
            font-size: 14px;
            font-weight: 500;
            transition: border-color 0.2s, box-shadow 0.2s;
        }
        .data-input:focus {
            outline: none;
            border-color: #e94560;
            box-shadow: 0 0 0 3px rgba(233, 69, 96, 0.1);
        }
        .data-input.modified {
            border-color: #ffc107;
            background: #fffbeb;
        }
        
        .preview-section {
            margin-bottom: 20px;
            text-align: center;
        }
        .preview-section img {
            max-width: 100%;
            max-height: 200px;
            border-radius: 10px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        }
        .preview-section .preview-label {
            color: #888;
            font-size: 12px;
            margin-top: 8px;
        }
        
        .result {
            margin-top: 25px;
            padding: 20px;
            border-radius: 12px;
            display: none;
        }
        .result.show { display: block; }
        .result.success { background: #d4edda; border: 1px solid #c3e6cb; color: #155724; }
        .result.error { background: #f8d7da; border: 1px solid #f5c6cb; color: #721c24; }
        .result.info { background: #e7f3ff; border: 1px solid #b6d4fe; color: #084298; }
        .result-title { font-weight: 600; margin-bottom: 12px; font-size: 18px; }
        .result-content { font-size: 14px; line-height: 1.7; white-space: pre-wrap; }
        
        .loading { display: none; text-align: center; margin-top: 25px; }
        .loading.show { display: block; }
        .spinner {
            border: 3px solid #f3f3f3;
            border-top: 3px solid #e94560;
            border-radius: 50%;
            width: 40px;
            height: 40px;
            animation: spin 1s linear infinite;
            margin: 0 auto 12px;
        }
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        
        .btn-group { display: flex; gap: 10px; margin-top: 20px; }
        .btn-group .btn { flex: 1; margin-top: 0; }
        
        .match-item { display: flex; align-items: center; gap: 8px; padding: 6px 0; }
        .match-icon { font-size: 16px; }
        
        @media (max-width: 500px) {
            .data-row { flex-direction: column; align-items: flex-start; gap: 5px; }
            .data-label { min-width: auto; }
            .data-input { width: 100%; }
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🔍 KOSHA 교육이수증 검증</h1>
        <p class="subtitle">이수증 이미지를 업로드하고 진위여부를 확인하세요</p>
        
        <div class="step-indicator">
            <div class="step active" id="step1">
                <span class="step-num">1</span>
                <span>이미지 업로드</span>
            </div>
            <div class="step" id="step2">
                <span class="step-num">2</span>
                <span>데이터 확인</span>
            </div>
            <div class="step" id="step3">
                <span class="step-num">3</span>
                <span>검증 결과</span>
            </div>
        </div>
        
        <div id="uploadSection">
            <div class="upload-area" id="uploadArea">
                <div id="uploadContent">
                    <div class="upload-icon">📄</div>
                    <div class="upload-text">이미지를 드래그하거나 클릭하여 선택</div>
                    <div class="upload-hint">JPG, PNG 파일 지원 (최대 10MB)</div>
                </div>
                <img id="imagePreview" class="image-preview" style="display: none;">
            </div>
            <input type="file" id="fileInput" accept="image/*">
            <div id="fileInfo" class="file-info" style="display: none;"></div>
            <button class="btn" id="extractBtn" disabled>📋 데이터 추출하기</button>
        </div>
        
        <div class="extracted-data" id="extractedSection">
            <div class="preview-section" id="previewSection" style="display: none;">
                <img id="extractedPreview" src="">
                <div class="preview-label">업로드된 이미지</div>
            </div>
            <h3>📋 추출된 데이터</h3>
            <p class="edit-hint">⚠️ OCR 인식 오류 시 수동으로 수정할 수 있습니다</p>
            <div class="data-row">
                <span class="data-label">이름</span>
                <input type="text" class="data-input" id="extName" placeholder="이름">
            </div>
            <div class="data-row">
                <span class="data-label">생년월일</span>
                <input type="text" class="data-input" id="extBirth" placeholder="예: 1990.01.01">
            </div>
            <div class="data-row">
                <span class="data-label">등록번호</span>
                <input type="text" class="data-input" id="extReg" placeholder="등록번호">
            </div>
            <div class="data-row">
                <span class="data-label">이수일자</span>
                <input type="text" class="data-input" id="extDate" placeholder="예: 2024.01.01">
            </div>
            <div class="data-row">
                <span class="data-label">교육기관</span>
                <input type="text" class="data-input" id="extInst" placeholder="교육기관명">
            </div>
            <div class="btn-group">
                <button class="btn btn-secondary" id="resetBtn">🔄 다시 선택</button>
                <button class="btn" id="verifyBtn">✅ 검증하기</button>
            </div>
        </div>
        
        <div class="loading" id="loading">
            <div class="spinner"></div>
            <div id="loadingText">처리 중...</div>
        </div>
        
        <div class="result" id="result"></div>
    </div>

    <script>
        const uploadArea = document.getElementById('uploadArea');
        const uploadContent = document.getElementById('uploadContent');
        const imagePreview = document.getElementById('imagePreview');
        const fileInput = document.getElementById('fileInput');
        const extractBtn = document.getElementById('extractBtn');
        const verifyBtn = document.getElementById('verifyBtn');
        const resetBtn = document.getElementById('resetBtn');
        const fileInfo = document.getElementById('fileInfo');
        const loading = document.getElementById('loading');
        const loadingText = document.getElementById('loadingText');
        const result = document.getElementById('result');
        const uploadSection = document.getElementById('uploadSection');
        const extractedSection = document.getElementById('extractedSection');
        const previewSection = document.getElementById('previewSection');
        const extractedPreview = document.getElementById('extractedPreview');
        
        let selectedFile = null;
        let originalExtractedData = null;
        let qrData = null;
        let imageDataUrl = null;

        // 업로드 영역 클릭
        uploadArea.addEventListener('click', () => fileInput.click());
        
        // 드래그 앤 드롭
        uploadArea.addEventListener('dragover', (e) => { e.preventDefault(); uploadArea.classList.add('dragover'); });
        uploadArea.addEventListener('dragleave', () => uploadArea.classList.remove('dragover'));
        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            if (e.dataTransfer.files.length > 0) handleFile(e.dataTransfer.files[0]);
        });
        
        fileInput.addEventListener('change', (e) => { if (e.target.files.length > 0) handleFile(e.target.files[0]); });

        function handleFile(file) {
            selectedFile = file;
            fileInfo.textContent = '선택된 파일: ' + file.name + ' (' + (file.size / 1024).toFixed(2) + ' KB)';
            fileInfo.style.display = 'block';
            extractBtn.disabled = false;
            result.classList.remove('show');
            
            // 이미지 미리보기 생성
            const reader = new FileReader();
            reader.onload = (e) => {
                imageDataUrl = e.target.result;
                imagePreview.src = imageDataUrl;
                imagePreview.style.display = 'block';
                uploadContent.style.display = 'none';
                uploadArea.classList.add('has-preview');
            };
            reader.readAsDataURL(file);
        }

        function updateStep(step) {
            document.getElementById('step1').className = step >= 1 ? (step > 1 ? 'step completed' : 'step active') : 'step';
            document.getElementById('step2').className = step >= 2 ? (step > 2 ? 'step completed' : 'step active') : 'step';
            document.getElementById('step3').className = step >= 3 ? 'step active' : 'step';
        }
        
        // 입력 필드 변경 감지 (수정되었음을 표시)
        ['extName', 'extBirth', 'extReg', 'extDate', 'extInst'].forEach(id => {
            const input = document.getElementById(id);
            input.addEventListener('input', function() {
                this.classList.add('modified');
            });
        });

        // 추출 버튼 클릭
        extractBtn.addEventListener('click', async () => {
            if (!selectedFile) return;
            
            const formData = new FormData();
            formData.append('image', selectedFile);
            
            extractBtn.disabled = true;
            loading.classList.add('show');
            loadingText.textContent = 'QR코드 및 텍스트 추출 중...';
            result.classList.remove('show');
            
            try {
                const response = await fetch('/api/verify/kosha/extract', { method: 'POST', body: formData });
                const data = await response.json();
                
                loading.classList.remove('show');
                
                if (!response.ok) {
                    extractBtn.disabled = false;
                    result.className = 'result error show';
                    result.innerHTML = '<div class="result-title">❌ 추출 실패</div><div class="result-content">' + (data.error || data.message) + '</div>';
                    return;
                }
                
                originalExtractedData = data.extractedData;
                qrData = data.qrData;
                
                // 입력 필드에 추출된 데이터 설정 (수정 가능)
                document.getElementById('extName').value = originalExtractedData.name || '';
                document.getElementById('extBirth').value = originalExtractedData.birthDate || '';
                document.getElementById('extReg').value = originalExtractedData.registrationNumber || '';
                document.getElementById('extDate').value = originalExtractedData.completionDate || '';
                document.getElementById('extInst').value = originalExtractedData.institution || '';
                
                // 수정 상태 초기화
                ['extName', 'extBirth', 'extReg', 'extDate', 'extInst'].forEach(id => {
                    document.getElementById(id).classList.remove('modified');
                });
                
                // 이미지 미리보기 표시 (추출 섹션에도)
                if (imageDataUrl) {
                    extractedPreview.src = imageDataUrl;
                    previewSection.style.display = 'block';
                }
                
                uploadSection.style.display = 'none';
                extractedSection.classList.add('show');
                updateStep(2);
                
            } catch (error) {
                loading.classList.remove('show');
                extractBtn.disabled = false;
                result.className = 'result error show';
                result.innerHTML = '<div class="result-title">❌ 오류 발생</div><div class="result-content">' + error.message + '</div>';
            }
        });

        // 검증 버튼 클릭
        verifyBtn.addEventListener('click', async () => {
            if (!qrData) return;
            
            // 입력 필드에서 현재 값 가져오기 (사용자가 수정했을 수 있음)
            const currentExtractedData = {
                name: document.getElementById('extName').value.trim(),
                birthDate: document.getElementById('extBirth').value.trim(),
                registrationNumber: document.getElementById('extReg').value.trim(),
                completionDate: document.getElementById('extDate').value.trim(),
                institution: document.getElementById('extInst').value.trim()
            };
            
            verifyBtn.disabled = true;
            loading.classList.add('show');
            loadingText.textContent = 'KOSHA 서버에서 검증 중...';
            result.classList.remove('show');
            
            try {
                const response = await fetch('/api/verify/kosha', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ qrData, extractedData: currentExtractedData })
                });
                const data = await response.json();
                
                loading.classList.remove('show');
                updateStep(3);
                result.classList.add('show');
                
                if (data.isValid) {
                    result.className = 'result success show';
                    let matchHtml = '';
                    if (data.matchDetails) {
                        for (const [key, value] of Object.entries(data.matchDetails)) {
                            matchHtml += '<div class="match-item"><span class="match-icon">' + (value ? '✅' : '❌') + '</span><span>' + key + ': ' + (value ? '일치' : '불일치') + '</span></div>';
                        }
                    }
                    result.innerHTML = '<div class="result-title">✅ 검증 성공</div><div class="result-content">' + (data.message || '모든 정보가 일치합니다.') + '</div>' + matchHtml;
                } else {
                    result.className = 'result error show';
                    let matchHtml = '';
                    if (data.matchDetails) {
                        for (const [key, value] of Object.entries(data.matchDetails)) {
                            matchHtml += '<div class="match-item"><span class="match-icon">' + (value ? '✅' : '❌') + '</span><span>' + key + ': ' + (value ? '일치' : '불일치') + '</span></div>';
                        }
                    }
                    result.innerHTML = '<div class="result-title">❌ 검증 실패</div><div class="result-content">' + (data.message || '정보가 일치하지 않습니다.') + '</div>' + matchHtml;
                }
                
                verifyBtn.disabled = false;
            } catch (error) {
                loading.classList.remove('show');
                verifyBtn.disabled = false;
                result.className = 'result error show';
                result.innerHTML = '<div class="result-title">❌ 오류 발생</div><div class="result-content">' + error.message + '</div>';
            }
        });

        // 리셋 버튼 클릭
        resetBtn.addEventListener('click', () => {
            selectedFile = null;
            originalExtractedData = null;
            qrData = null;
            imageDataUrl = null;
            fileInput.value = '';
            fileInfo.style.display = 'none';
            extractBtn.disabled = true;
            uploadSection.style.display = 'block';
            extractedSection.classList.remove('show');
            result.classList.remove('show');
            
            // 이미지 미리보기 초기화
            imagePreview.style.display = 'none';
            imagePreview.src = '';
            uploadContent.style.display = 'block';
            uploadArea.classList.remove('has-preview');
            previewSection.style.display = 'none';
            extractedPreview.src = '';
            
            // 입력 필드 초기화
            ['extName', 'extBirth', 'extReg', 'extDate', 'extInst'].forEach(id => {
                const input = document.getElementById(id);
                input.value = '';
                input.classList.remove('modified');
            });
            updateStep(1);
        });
    </script>
</body>
</html>
  `);
});

// 서버 시작 (로컬 개발 시에만)
if (process.env.NODE_ENV !== 'production' || !process.env.VERCEL) {
  app.listen(PORT, async () => {
    console.log(`\n🚀 검증 서비스가 포트 ${PORT}에서 실행 중입니다.`);
    console.log(`📌 환경: ${process.env.NODE_ENV || 'development'}`);
    console.log(`\n📍 엔드포인트:`);
    console.log(`   - GET  http://localhost:${PORT}/`);
    console.log(`   - GET  http://localhost:${PORT}/api/verify/health`);
    console.log(`   - GET  http://localhost:${PORT}/api/verify/db/check`);
    console.log(`   - POST http://localhost:${PORT}/api/verify/kosha`);
    console.log(`   - POST http://localhost:${PORT}/api/verify/kosha/upload`);
    
    // 데이터베이스 연결 확인
    try {
      const { DatabaseService } = await import('./services/database.service');
      const dbService = new DatabaseService();
      const connected = await dbService.testConnection();
      const tablesOk = await dbService.checkTables();
      await dbService.close();
      
      if (connected && tablesOk) {
        console.log(`\n✅ 데이터베이스 연결 및 테이블 확인 완료`);
      } else {
        console.log(`\n⚠️  데이터베이스 연결 또는 테이블 확인 실패`);
        console.log(`   /api/verify/db/check 엔드포인트로 상세 확인 가능`);
      }
    } catch (error: any) {
      console.log(`\n⚠️  데이터베이스 연결 확인 중 오류: ${error.message}`);
      console.log(`   /api/verify/db/check 엔드포인트로 상세 확인 가능`);
    }
    
    console.log(`\n`);
  });
}

export default app;

