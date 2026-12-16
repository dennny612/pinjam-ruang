import mysql from 'mysql2/promise';
import { env } from './env';

const isLocal = env.DB_HOST === 'localhost' || env.DB_HOST === '127.0.0.1';

// Create a connection pool to MySQL database
export const db = mysql.createPool({
  host: env.DB_HOST,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  port: env.DB_PORT,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // Database cloud (TiDB, dll.) biasanya mewajibkan SSL
  ...(isLocal ? {} : { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } }),
});
