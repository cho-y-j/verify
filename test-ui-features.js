/**
 * UI 기능 테스트 - 추출 후 수정 및 검증 테스트
 */
const fs = require('fs');
const path = require('path');
const FormData = require('form-data');
const http = require('http');

const BASE_URL = 'http://localhost:3000';

async function testExtractAndVerify() {
    console.log('=== UI 기능 테스트 ===\n');

    // 1. 추출 테스트
    console.log('1. 데이터 추출 테스트...');
    const imagePath = path.join(__dirname, '1_12.jpg');
    
    if (!fs.existsSync(imagePath)) {
        console.error('테스트 이미지가 없습니다:', imagePath);
        return;
    }

    const formData = new FormData();
    formData.append('image', fs.createReadStream(imagePath));

    const extractResult = await new Promise((resolve, reject) => {
        const req = http.request(`${BASE_URL}/api/verify/kosha/extract`, {
            method: 'POST',
            headers: formData.getHeaders()
        }, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    resolve({ status: res.statusCode, data: JSON.parse(data) });
                } catch (e) {
                    resolve({ status: res.statusCode, data: data });
                }
            });
        });
        req.on('error', reject);
        formData.pipe(req);
    });

    if (extractResult.status !== 200) {
        console.error('추출 실패:', extractResult.data);
        return;
    }

    console.log('✅ 추출 성공!');
    console.log('추출된 데이터:');
    console.log('  - 이름:', extractResult.data.extractedData.name);
    console.log('  - 생년월일:', extractResult.data.extractedData.birthDate);
    console.log('  - 등록번호:', extractResult.data.extractedData.registrationNumber);
    console.log('  - 이수일자:', extractResult.data.extractedData.completionDate);
    console.log('  - 교육기관:', extractResult.data.extractedData.institution);
    console.log();

    // 2. 수정된 데이터로 검증 테스트
    console.log('2. 수정된 데이터로 검증 테스트...');
    
    // 원본 데이터 (사용자가 수정하지 않은 경우)
    const originalData = extractResult.data.extractedData;
    const qrData = extractResult.data.qrData;

    const verifyResult = await new Promise((resolve, reject) => {
        const postData = JSON.stringify({
            qrData: qrData,
            extractedData: originalData
        });

        const req = http.request(`${BASE_URL}/api/verify/kosha`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(postData)
            }
        }, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    resolve({ status: res.statusCode, data: JSON.parse(data) });
                } catch (e) {
                    resolve({ status: res.statusCode, data: data });
                }
            });
        });
        req.on('error', reject);
        req.write(postData);
        req.end();
    });

    console.log('검증 결과:');
    console.log('  - 상태:', verifyResult.status);
    console.log('  - 유효성:', verifyResult.data.isValid ? '✅ 유효' : '❌ 무효');
    console.log('  - 메시지:', verifyResult.data.message);
    if (verifyResult.data.matchDetails) {
        console.log('  - 일치 항목:');
        for (const [key, value] of Object.entries(verifyResult.data.matchDetails)) {
            console.log(`    - ${key}: ${value ? '✅ 일치' : '❌ 불일치'}`);
        }
    }
    console.log();

    // 3. 수정된 데이터로 검증 테스트 (잘못된 데이터)
    console.log('3. 잘못된 데이터로 검증 테스트...');
    
    const modifiedData = {
        ...originalData,
        name: '잘못된이름'  // 이름을 잘못 수정
    };

    const wrongVerifyResult = await new Promise((resolve, reject) => {
        const postData = JSON.stringify({
            qrData: qrData,
            extractedData: modifiedData
        });

        const req = http.request(`${BASE_URL}/api/verify/kosha`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(postData)
            }
        }, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    resolve({ status: res.statusCode, data: JSON.parse(data) });
                } catch (e) {
                    resolve({ status: res.statusCode, data: data });
                }
            });
        });
        req.on('error', reject);
        req.write(postData);
        req.end();
    });

    console.log('검증 결과 (잘못된 데이터):');
    console.log('  - 상태:', wrongVerifyResult.status);
    console.log('  - 유효성:', wrongVerifyResult.data.isValid ? '✅ 유효' : '❌ 무효 (예상됨)');
    console.log('  - 메시지:', wrongVerifyResult.data.message);
    if (wrongVerifyResult.data.matchDetails) {
        console.log('  - 일치 항목:');
        for (const [key, value] of Object.entries(wrongVerifyResult.data.matchDetails)) {
            console.log(`    - ${key}: ${value ? '✅ 일치' : '❌ 불일치'}`);
        }
    }
    console.log();

    console.log('=== 테스트 완료 ===');
}

testExtractAndVerify().catch(console.error);

