import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

/**
 * 데이터베이스 연결 서비스
 */
export class DatabaseService {
  private pool: Pool | null = null;

  constructor() {
    this.initializePool();
  }

  /**
   * PostgreSQL 연결 풀 초기화
   */
  private initializePool() {
    const databaseUrl = process.env.DATABASE_URL;

    if (!databaseUrl) {
      console.warn('DATABASE_URL이 설정되지 않았습니다.');
      return;
    }

    try {
      // 기존에 잘 쓰던 방식: connectionString 직접 사용
      this.pool = new Pool({
        connectionString: databaseUrl,
        ssl: {
          rejectUnauthorized: false
        },
      });

      // 연결 테스트
      this.pool.on('connect', () => {
        console.log('✅ 데이터베이스 연결 성공');
      });

      this.pool.on('error', (err) => {
        console.error('❌ 데이터베이스 연결 오류:', err);
      });
    } catch (error) {
      console.error('데이터베이스 풀 초기화 오류:', error);
    }
  }

  /**
   * 데이터베이스 연결 테스트
   */
  async testConnection(): Promise<boolean> {
    if (!this.pool) {
      const databaseUrl = process.env.DATABASE_URL;
      console.error('데이터베이스 풀이 초기화되지 않았습니다.');
      console.error('DATABASE_URL 존재 여부:', !!databaseUrl);
      if (databaseUrl) {
        console.error('DATABASE_URL 시작 부분:', databaseUrl.substring(0, 30) + '...');
      }
      return false;
    }

    try {
      const result = await this.pool.query('SELECT NOW() as current_time, version() as pg_version');
      console.log('✅ 데이터베이스 연결 테스트 성공');
      console.log('   현재 시간:', result.rows[0].current_time);
      console.log('   PostgreSQL 버전:', result.rows[0].pg_version.split(' ')[0] + ' ' + result.rows[0].pg_version.split(' ')[1]);
      return true;
    } catch (error: any) {
      console.error('❌ 데이터베이스 연결 테스트 실패:', error.message);
      console.error('   오류 상세:', error);
      throw error; // 오류를 다시 throw하여 상위에서 처리할 수 있도록
    }
  }

  /**
   * 검증 테이블 존재 확인
   */
  async checkTables(): Promise<boolean> {
    if (!this.pool) {
      return false;
    }

    try {
      const tables = [
        'verify_verification_jobs',
        'verify_verification_history',
        'verify_verification_alerts'
      ];

      for (const table of tables) {
        const result = await this.pool.query(`
          SELECT EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = $1
          );
        `, [table]);

        if (result.rows[0].exists) {
          console.log(`✅ 테이블 존재: ${table}`);
        } else {
          console.log(`❌ 테이블 없음: ${table}`);
          return false;
        }
      }

      return true;
    } catch (error: any) {
      console.error('테이블 확인 오류:', error.message);
      return false;
    }
  }

  /**
   * 쿼리 실행
   */
  async query(text: string, params?: any[]) {
    if (!this.pool) {
      throw new Error('데이터베이스 풀이 초기화되지 않았습니다.');
    }
    return this.pool.query(text, params);
  }

  /**
   * 연결 종료
   */
  async close() {
    if (this.pool) {
      await this.pool.end();
      console.log('데이터베이스 연결 종료');
    }
  }
}

