const express = require('express');
const router = express.Router();

const db = require('../config/db');

const complaintController = require('../controllers/complaintController');
const authController = require('../controllers/authController');
const upload = require('../middlewares/upload');
const verifyToken = require('../middlewares/auth');

router.get('/status', (req, res) => {
    res.json({ 
        success: true, 
        message: '🟢 CivicConnect API ทำงานปกติครับผม!',
        timestamp: new Date()
    });
});

router.get('/categories', complaintController.getCategories);

router.post('/complaints', upload.single('evidence_image'), complaintController.createComplaint);

router.get('/track/:id', async (req, res) => {
    try {
        const trackingId = req.params.id;
        
        const [complaints] = await db.query('SELECT * FROM complaints WHERE tracking_id = ?', [trackingId]);
        
        if (complaints.length === 0) {
            return res.status(404).json({ message: 'ไม่พบข้อมูล Tracking ID นี้' });
        }

        const complaint = complaints[0];

        const [logs] = await db.query('SELECT * FROM complaint_logs WHERE complaint_id = ? ORDER BY created_at DESC', [complaint.id]);

        res.json({ complaint: complaint, logs: logs });

    } catch (error) {
        console.error('Track API Error:', error);
        res.status(500).json({ message: 'เกิดข้อผิดพลาดในการดึงข้อมูลที่เซิร์ฟเวอร์' });
    }
});


router.post('/login', authController.login);

router.get('/me', verifyToken, (req, res) => {
    res.json({ message: 'คุณได้รับอนุญาตให้เข้าถึงข้อมูล', user: req.user });
});

router.get('/admin/complaints', verifyToken, complaintController.getAllComplaints);

router.put('/admin/complaints/:id/status', verifyToken, upload.single('resolved_image'), complaintController.updateStatus);

router.delete('/admin/complaints/:id', verifyToken, complaintController.deleteComplaint);


module.exports = router;