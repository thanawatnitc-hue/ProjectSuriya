const mysql = require('mysql2/promise');
require('dotenv').config();
const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4' 
});

db.getConnection()
    .then(connection => {
        console.log('✅ เชื่อมต่อฐานข้อมูล MySQL (complaint_db) สำเร็จ!');
        connection.release();
    })
    .catch(err => {
        console.error('❌ ไม่สามารถเชื่อมต่อฐานข้อมูลได้:', err.message);
    });

module.exports = db;