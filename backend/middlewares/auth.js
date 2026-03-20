const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // รูปแบบคือ "Bearer <token>"

    if (!token) {
        return res.status(401).json({ error: 'กรุณาเข้าสู่ระบบก่อนใช้งาน (No Token)' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, decodedUser) => {
        if (err) {
            return res.status(403).json({ error: 'Token ไม่ถูกต้องหรือหมดอายุแล้ว (Invalid Token)' });
        }

        req.user = decodedUser;
        next(); 
    });
};