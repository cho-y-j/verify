/**
 * GitHub API를 사용하여 파일을 직접 푸시하는 스크립트
 * 주의: Personal Access Token이 필요합니다
 */
const fs = require('fs');
const path = require('path');
const https = require('https');

const GITHUB_OWNER = 'cho-y-j';
const GITHUB_REPO = 'verify';
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;

if (!GITHUB_TOKEN) {
  console.error('❌ GitHub Personal Access Token이 필요합니다.');
  console.error('환경 변수 GITHUB_TOKEN 또는 GH_TOKEN을 설정해주세요.');
  console.error('\n토큰 생성 방법:');
  console.error('1. GitHub → Settings → Developer settings → Personal access tokens');
  console.error('2. "Generate new token" 클릭');
  console.error('3. repo 권한 선택');
  console.error('4. 토큰 생성 후 환경 변수로 설정');
  process.exit(1);
}

// .gitignore에 있는 파일들 제외
const IGNORE_PATTERNS = [
  'node_modules',
  'dist',
  'uploads',
  '.env',
  '.env.local',
  '.env*.local',
  '*.log',
  '.DS_Store',
  '.vercel',
  '*.jpg',
  '*.jpeg',
  '*.png',
  '*.pdf',
  '.git'
];

function shouldIgnore(filePath) {
  const relativePath = path.relative(__dirname, filePath);
  return IGNORE_PATTERNS.some(pattern => {
    if (pattern.includes('*')) {
      const regex = new RegExp(pattern.replace(/\*/g, '.*'));
      return regex.test(relativePath);
    }
    return relativePath.includes(pattern);
  });
}

function getAllFiles(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  
  files.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isDirectory()) {
      if (!shouldIgnore(filePath)) {
        getAllFiles(filePath, fileList);
      }
    } else {
      if (!shouldIgnore(filePath)) {
        fileList.push(filePath);
      }
    }
  });
  
  return fileList;
}

function makeRequest(options, data) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });
    
    req.on('error', reject);
    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

async function getOrCreateBranch() {
  console.log('📋 브랜치 확인 중...');
  
  // main 브랜치 확인
  const options = {
    hostname: 'api.github.com',
    path: `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/refs/heads/main`,
    method: 'GET',
    headers: {
      'Authorization': `token ${GITHUB_TOKEN}`,
      'User-Agent': 'Node.js',
      'Accept': 'application/vnd.github.v3+json'
    }
  };
  
  const result = await makeRequest(options);
  
  if (result.status === 200) {
    console.log('✅ main 브랜치 확인됨');
    return result.data.object.sha;
  } else if (result.status === 404) {
    console.log('⚠️  main 브랜치가 없습니다. 생성 중...');
    // 기본 브랜치 생성은 첫 커밋이 필요하므로 나중에 처리
    return null;
  } else {
    throw new Error(`브랜치 확인 실패: ${result.status} - ${JSON.stringify(result.data)}`);
  }
}

async function createBlob(content) {
  const options = {
    hostname: 'api.github.com',
    path: `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/blobs`,
    method: 'POST',
    headers: {
      'Authorization': `token ${GITHUB_TOKEN}`,
      'User-Agent': 'Node.js',
      'Accept': 'application/vnd.github.v3+json',
      'Content-Type': 'application/json'
    }
  };
  
  const data = {
    content: content,
    encoding: 'base64'
  };
  
  const result = await makeRequest(options, data);
  
  if (result.status !== 201) {
    throw new Error(`Blob 생성 실패: ${result.status} - ${JSON.stringify(result.data)}`);
  }
  
  return result.data.sha;
}

async function createTree(baseTreeSha, files) {
  const tree = [];
  
  for (const file of files) {
    const relativePath = path.relative(__dirname, file);
    const content = fs.readFileSync(file);
    const blobSha = await createBlob(content.toString('base64'));
    
    tree.push({
      path: relativePath.replace(/\\/g, '/'),
      mode: '100644',
      type: 'blob',
      sha: blobSha
    });
    
    console.log(`  ✓ ${relativePath}`);
  }
  
  const options = {
    hostname: 'api.github.com',
    path: `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/trees`,
    method: 'POST',
    headers: {
      'Authorization': `token ${GITHUB_TOKEN}`,
      'User-Agent': 'Node.js',
      'Accept': 'application/vnd.github.v3+json',
      'Content-Type': 'application/json'
    }
  };
  
  const data = {
    base_tree: baseTreeSha,
    tree: tree
  };
  
  const result = await makeRequest(options, data);
  
  if (result.status !== 201) {
    throw new Error(`Tree 생성 실패: ${result.status} - ${JSON.stringify(result.data)}`);
  }
  
  return result.data.sha;
}

async function createCommit(treeSha, parentSha, message) {
  const options = {
    hostname: 'api.github.com',
    path: `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/commits`,
    method: 'POST',
    headers: {
      'Authorization': `token ${GITHUB_TOKEN}`,
      'User-Agent': 'Node.js',
      'Accept': 'application/vnd.github.v3+json',
      'Content-Type': 'application/json'
    }
  };
  
  const data = {
    message: message,
    tree: treeSha,
    parents: parentSha ? [parentSha] : []
  };
  
  const result = await makeRequest(options, data);
  
  if (result.status !== 201) {
    throw new Error(`Commit 생성 실패: ${result.status} - ${JSON.stringify(result.data)}`);
  }
  
  return result.data.sha;
}

async function updateRef(commitSha) {
  const options = {
    hostname: 'api.github.com',
    path: `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/refs/heads/main`,
    method: 'PATCH',
    headers: {
      'Authorization': `token ${GITHUB_TOKEN}`,
      'User-Agent': 'Node.js',
      'Accept': 'application/vnd.github.v3+json',
      'Content-Type': 'application/json'
    }
  };
  
  const data = {
    sha: commitSha,
    force: false
  };
  
  const result = await makeRequest(options, data);
  
  if (result.status !== 200) {
    // main 브랜치가 없으면 생성
    if (result.status === 404) {
      const createOptions = {
        hostname: 'api.github.com',
        path: `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/refs`,
        method: 'POST',
        headers: {
          'Authorization': `token ${GITHUB_TOKEN}`,
          'User-Agent': 'Node.js',
          'Accept': 'application/vnd.github.v3+json',
          'Content-Type': 'application/json'
        }
      };
      
      const createData = {
        ref: 'refs/heads/main',
        sha: commitSha
      };
      
      const createResult = await makeRequest(createOptions, createData);
      if (createResult.status !== 201) {
        throw new Error(`브랜치 생성 실패: ${createResult.status} - ${JSON.stringify(createResult.data)}`);
      }
      return;
    }
    throw new Error(`Ref 업데이트 실패: ${result.status} - ${JSON.stringify(result.data)}`);
  }
}

async function main() {
  try {
    console.log('🚀 GitHub에 푸시 시작...\n');
    
    // 커밋 메시지 읽기
    let commitMessage = 'feat: 이미지 미리보기 및 데이터 수동 수정 기능 추가';
    if (fs.existsSync(path.join(__dirname, 'COMMIT_MESSAGE.txt'))) {
      commitMessage = fs.readFileSync(path.join(__dirname, 'COMMIT_MESSAGE.txt'), 'utf-8').trim();
    }
    
    // 파일 목록 가져오기
    console.log('📁 파일 목록 수집 중...');
    const files = getAllFiles(__dirname);
    console.log(`✅ ${files.length}개 파일 발견\n`);
    
    // 현재 브랜치의 최신 커밋 가져오기
    const latestCommitSha = await getOrCreateBranch();
    
    // Tree 생성
    console.log('🌳 Tree 생성 중...');
    const treeSha = await createTree(latestCommitSha, files);
    console.log('✅ Tree 생성 완료\n');
    
    // Commit 생성
    console.log('💾 Commit 생성 중...');
    const commitSha = await createCommit(treeSha, latestCommitSha, commitMessage);
    console.log('✅ Commit 생성 완료\n');
    
    // Ref 업데이트
    console.log('📤 GitHub에 푸시 중...');
    await updateRef(commitSha);
    console.log('✅ 푸시 완료!\n');
    
    console.log(`🎉 성공! https://github.com/${GITHUB_OWNER}/${GITHUB_REPO} 에서 확인하세요.`);
    
  } catch (error) {
    console.error('❌ 오류 발생:', error.message);
    if (error.stack) {
      console.error(error.stack);
    }
    process.exit(1);
  }
}

main();

