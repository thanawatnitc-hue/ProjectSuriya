const db = require('../config/db');
const jwt = require('jsonwebtoken');

exports.login = async (req, res) => {
    try {
        const { username, password } = req.body;

        const [users] = await db.query('SELECT * FROM users WHERE username = ? AND is_active = TRUE', [username]);
        
        if (users.length === 0) {
            return res.status(401).json({ error: 'Username หรือ Password ไม่ถูกต้อง' });
        }

        const user = users[0];

        if (password !== user.password) {
            return res.status(401).json({ error: 'Username หรือ Password ไม่ถูกต้อง' });
        }

        const tokenPayload = {
            id: user.id,
            username: user.username,
            role: user.role,
            fullname: user.fullname,
            department_id: user.department_id
        };
        const token = jwt.sign(tokenPayload, process.env.JWT_SECRET, { expiresIn: '8h' });

        res.json({
            message: 'เข้าสู่ระบบสำเร็จ',
            token: token,
            user: tokenPayload
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ' });
    }
};