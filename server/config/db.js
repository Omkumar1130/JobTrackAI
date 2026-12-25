const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
dotenv.config();

const DB_NAME = process.env.DB_NAME || 'jobtrack_ai';

let pool;

async function initializeDatabase() {
  try {
    const isCloudDB = !!(
      process.env.DATABASE_URL ||
      process.env.DB_SSL === 'true' ||
      (process.env.DB_HOST && process.env.DB_HOST !== 'localhost' && process.env.DB_HOST !== '127.0.0.1')
    );

    // SSL configuration for cloud MySQL (TiDB Cloud, Aiven, Railway, etc.)
    const sslConfig = (process.env.DB_SSL === 'true' || isCloudDB)
      ? { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED === 'true' }
      : undefined;

    // 1. In local development, ensure database exists. On cloud databases, skip or handle safely.
    if (!process.env.DATABASE_URL && (process.env.DB_HOST === 'localhost' || process.env.DB_HOST === '127.0.0.1' || !process.env.DB_HOST)) {
      try {
        const rootConfig = {
          host: process.env.DB_HOST || 'localhost',
          port: parseInt(process.env.DB_PORT || '3306', 10),
          user: process.env.DB_USER || 'root',
          password: process.env.DB_PASSWORD || 'password',
        };
        const connection = await mysql.createConnection(rootConfig);
        await connection.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
        await connection.end();
      } catch (dbErr) {
        console.warn('[Database] Pre-check CREATE DATABASE skipped (safe for managed cloud DBs):', dbErr.message);
      }
    }

    // 2. Initialize connection pool
    if (process.env.DATABASE_URL) {
      pool = mysql.createPool({
        uri: process.env.DATABASE_URL,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        charset: 'utf8mb4',
        ...(sslConfig ? { ssl: sslConfig } : {}),
      });
    } else {
      pool = mysql.createPool({
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '3306', 10),
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || 'password',
        database: DB_NAME,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        charset: 'utf8mb4',
        ...(sslConfig ? { ssl: sslConfig } : {}),
      });
    }

    // Test connection
    await pool.query('SELECT 1');

    // 3. Create tables
    await createTables();

    // 3b. Run Prebuild Architecture Schema Migration
    const { runPrebuildMigration } = require('../migrations/prebuildMigration');
    await runPrebuildMigration(pool);

    // 4. Check if demo seeding is needed
    const { seedDemoDataIfEmpty } = require('../seeds/demoDataSeeder');
    await seedDemoDataIfEmpty(pool);

    console.log(`[Database] MySQL connected and initialized successfully (Cloud/SSL: ${!!sslConfig})`);
    return pool;
  } catch (error) {
    console.error('[Database Error] Failed to initialize MySQL:', error.message);
    throw error;
  }
}

async function createTables() {
  // Users table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      avatar_url VARCHAR(500) DEFAULT NULL,
      target_title VARCHAR(150) DEFAULT 'Software Engineer',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_email (email)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  // Job Applications table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS job_applications (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      company VARCHAR(200) NOT NULL,
      role VARCHAR(200) NOT NULL,
      status ENUM('applied', 'shortlisted', 'interview', 'offer', 'rejected') NOT NULL DEFAULT 'applied',
      job_type ENUM('Full-time', 'Internship', 'Contract', 'Part-time') DEFAULT 'Full-time',
      workplace_type ENUM('Remote', 'Hybrid', 'On-site') DEFAULT 'Remote',
      location VARCHAR(200) DEFAULT 'Remote',
      salary_range VARCHAR(100) DEFAULT NULL,
      application_date DATE NOT NULL,
      deadline_date DATE DEFAULT NULL,
      job_url VARCHAR(500) DEFAULT NULL,
      job_description TEXT DEFAULT NULL,
      notes TEXT DEFAULT NULL,
      interview_rounds JSON DEFAULT NULL,
      ats_score INT DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_user_status (user_id, status),
      INDEX idx_deadline (deadline_date)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  // Resume Analyses table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS resume_analyses (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      job_application_id INT DEFAULT NULL,
      target_role VARCHAR(200) NOT NULL,
      target_company VARCHAR(200) DEFAULT 'Target Company',
      match_score INT NOT NULL,
      ats_formatting_score INT DEFAULT 85,
      missing_keywords JSON DEFAULT NULL,
      matching_keywords JSON DEFAULT NULL,
      suggestions JSON DEFAULT NULL,
      bullet_improvements JSON DEFAULT NULL,
      executive_summary TEXT DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_user_analysis (user_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  // AI Agent Artifacts table (Cover letters, cold emails, interview prep)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS ai_agent_artifacts (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      job_application_id INT DEFAULT NULL,
      agent_type VARCHAR(80) NOT NULL,
      title VARCHAR(255) NOT NULL,
      content MEDIUMTEXT NOT NULL,
      metadata JSON DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_user_agent (user_id, agent_type)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  // Community Salaries table (Anonymous crowdsourced)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS community_salaries (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company VARCHAR(200) NOT NULL,
      role VARCHAR(200) NOT NULL,
      experience_years VARCHAR(50) NOT NULL,
      salary_ctc VARCHAR(100) NOT NULL,
      base_salary VARCHAR(100) DEFAULT NULL,
      location VARCHAR(200) NOT NULL,
      offer_status ENUM('Accepted', 'Declined', 'Negotiating') DEFAULT 'Accepted',
      difficulty_rating INT DEFAULT 3,
      interview_experience TEXT DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_company (company),
      INDEX idx_role (role)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
}

function getPool() {
  if (!pool) {
    throw new Error('Database pool not initialized. Call initializeDatabase first.');
  }
  return pool;
}

module.exports = {
  initializeDatabase,
  getPool,
};
