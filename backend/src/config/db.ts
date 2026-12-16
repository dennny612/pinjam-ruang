import mysql from 'mysql2/promise';
import { env } from './env';

const isLocal = env.DB_HOST === 'localhost' || env.DB_HOST === '127.0.0.1';

// SSL: aktif otomatis untuk database cloud. Matikan dengan env DB_SSL=false
// (misalnya kalau database tidak mendukung SSL).
const useSsl = process.env.DB_SSL
  ? process.env.DB_SSL !== 'false'
  : !isLocal;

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
  ...(useSsl ? { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: false } } : {}),
});

// Tes koneksi saat server start, hasilnya tampil di Runtime Logs
db.query('SELECT 1')
  .then(() => console.log(`✅ Database terhubung (${env.DB_HOST}:${env.DB_PORT}/${env.DB_NAME}, ssl=${useSsl})`))
  .catch((err) => console.error('❌ Database GAGAL terhubung:', err.code, err.message));
