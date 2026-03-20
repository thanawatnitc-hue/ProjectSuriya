const db = require('../config/db');

exports.getCategories = async (req, res) => {
    try {
        const [categories] = await db.query(`
            SELECT c.id, c.name AS category_name, d.name AS department_name
            FROM categories c
            JOIN departments d ON c.department_id = d.id
            ORDER BY d.id, c.id
        `);
        res.json(categories);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'เกิดข้อผิดพลาดในการดึงข้อมูลหมวดหมู่' });
    }
};

exports.createComplaint = async (req, res) => {
    try {
        const { reporter_name, reporter_phone, category_id, title, description, location_text, latitude, longitude } = req.body;
        
        const evidence_image = req.file ? `/uploads/${req.file.filename}` : null;
        
        const tracking_id = 'TKT-' + Math.floor(100000 + Math.random() * 900000);

        const [result] = await db.query(
            `INSERT INTO complaints 
            (tracking_id, reporter_name, reporter_phone, category_id, title, description, location_text, latitude, longitude, evidence_image) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [tracking_id, reporter_name, reporter_phone || null, category_id, title, description, location_text, latitude || null, longitude || null, evidence_image]
        );

        await db.query(
            `INSERT INTO complaint_logs (complaint_id, action_type, new_status, note) 
            VALUES (?, 'status_change', 'pending', 'ระบบได้รับเรื่องร้องเรียนของคุณแล้ว และกำลังส่งต่อให้หน่วยงานที่เกี่ยวข้อง')`,
            [result.insertId]
        );

        res.status(201).json({ 
            message: 'ส่งเรื่องร้องเรียนสำเร็จ', 
            tracking_id: tracking_id 
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'เกิดข้อผิดพลาดในการบันทึกข้อมูล' });
    }
};

exports.getAllComplaints = async (req, res) => {
    try {
        const [complaints] = await db.query(`
            SELECT c.*, cat.name AS category_name 
            FROM complaints c
            LEFT JOIN categories cat ON c.category_id = cat.id
            ORDER BY c.created_at DESC
        `);
        res.json(complaints);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'เกิดข้อผิดพลาดในการดึงข้อมูลเรื่องร้องเรียน' });
    }
};

exports.updateStatus = async (req, res) => {
    try {
        const complaintId = req.params.id;
        const { status, note } = req.body;
        
        const imagePath = req.file ? `/uploads/${req.file.filename}` : null;

        let updateQuery = 'UPDATE complaints SET status = ?';
        let updateParams = [status];

        if (status === 'resolved' && imagePath) {
            updateQuery += ', resolved_image = ?';
            updateParams.push(imagePath);
        }
        
        updateQuery += ' WHERE id = ?';
        updateParams.push(complaintId);
        await db.query(updateQuery, updateParams);

        await db.query(
            'INSERT INTO complaint_logs (complaint_id, new_status, note, attached_image) VALUES (?, ?, ?, ?)',
            [complaintId, status, note, imagePath]
        );

        res.json({ message: 'อัปเดตสถานะและรูปภาพเรียบร้อยแล้ว' });

    } catch (error) {
        console.error('Update Status Error:', error);
        res.status(500).json({ message: 'เกิดข้อผิดพลาดในการอัปเดตข้อมูล' });
    }
};

exports.deleteComplaint = async (req, res) => {
    try {
        const complaintId = req.params.id;

        await db.query('DELETE FROM complaint_logs WHERE complaint_id = ?', [complaintId]);

        const [result] = await db.query('DELETE FROM complaints WHERE id = ?', [complaintId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'ไม่พบข้อมูลที่ต้องการลบ' });
        }

        res.json({ message: 'ลบข้อมูลสำเร็จ' });
    } catch (error) {
        console.error('Delete Complaint Error:', error);
        res.status(500).json({ message: 'เซิร์ฟเวอร์เกิดข้อผิดพลาดในการลบข้อมูล' });
    }
};