function handleKeyPress(event) {
    if (event.key === 'Enter') {
        trackComplaint();
    }
}

async function trackComplaint() {
    const trackingId = document.getElementById('trackingInput').value.trim().toUpperCase();
    const resultArea = document.getElementById('resultArea');

    if (!trackingId) {
        resultArea.innerHTML = '<div style="color: var(--danger); text-align: center; padding: 15px; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px;">⚠️ กรุณากรอกรหัส Tracking ID ก่อนค้นหา</div>';
        return;
    }

    resultArea.innerHTML = '<div style="text-align: center; color: var(--primary); padding: 20px; font-weight: 500;">⏳ กำลังค้นหาข้อมูล...</div>';

    try {
        const response = await axios.get(`${CONFIG.API_URL}/track/${trackingId}`);
        const { complaint, logs } = response.data;
        const getStatusHtml = (status) => {
            switch(status) {
                case 'pending': return '<span style="background: #fef3c7; color: #92400e; padding: 4px 12px; border-radius: 20px; font-size: 0.85rem; font-weight: 500;">🟡 รอดำเนินการ</span>';
                case 'in_progress': return '<span style="background: #dbeafe; color: #1e40af; padding: 4px 12px; border-radius: 20px; font-size: 0.85rem; font-weight: 500;">🔵 กำลังแก้ไข</span>';
                case 'resolved': return '<span style="background: #d1fae5; color: #065f46; padding: 4px 12px; border-radius: 20px; font-size: 0.85rem; font-weight: 500;">🟢 เสร็จสิ้น</span>';
                case 'rejected': return '<span style="background: #fee2e2; color: #991b1b; padding: 4px 12px; border-radius: 20px; font-size: 0.85rem; font-weight: 500; border: 1px solid #fca5a5;">🔴 ปฏิเสธเรื่อง (ยกเลิก)</span>';
                default: return `<span style="background: #f1f5f9; color: #475569; padding: 4px 12px; border-radius: 20px;">${status}</span>`;
            }
        };

        let rejectedBanner = '';
        if (complaint.status === 'rejected') {
            rejectedBanner = `
                <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 15px; margin-bottom: 20px; color: #991b1b; box-shadow: 0 2px 4px rgba(220,38,38,0.1);">
                    <strong style="font-size: 1.1rem;">⚠️ เรื่องร้องเรียนนี้ถูกปฏิเสธการดำเนินการ</strong><br>
                    <span style="font-size: 0.95rem;">โปรดตรวจสอบเหตุผลการปฏิเสธจากเจ้าหน้าที่ใน "ประวัติการดำเนินการ" ด้านล่าง</span>
                </div>
            `;
        }
        let html = `
            ${rejectedBanner} <div style="background: #f8fafc; padding: 25px; border-radius: 8px; border: 1px solid var(--border-light); margin-bottom: 30px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
                <h3 style="color: var(--primary); margin-bottom: 15px; font-size: 1.2rem; border-bottom: 2px solid var(--border-light); padding-bottom: 10px;">
                    📌 หัวข้อ: ${complaint.title}
                </h3>
                <div style="display: grid; gap: 12px; font-size: 0.95rem; color: var(--text-main);">
                    <p><strong style="color: var(--text-muted);">ผู้แจ้ง:</strong> ${complaint.reporter_name}</p>
                    <p><strong style="color: var(--text-muted);">สถานที่:</strong> ${complaint.location_text || complaint.location}</p>
                    <p><strong style="color: var(--text-muted);">รายละเอียด:</strong> ${complaint.description || '-'}</p>
                    <p style="margin-top: 5px;"><strong style="color: var(--text-muted);">สถานะปัจจุบัน:</strong> ${getStatusHtml(complaint.status)}</p>
                </div>
            </div>
            
            <h3 style="margin-bottom: 20px; color: var(--primary); font-size: 1.1rem;">📋 ประวัติการดำเนินการ (Timeline)</h3>
            <div style="margin-left: 15px; border-left: 2px solid var(--border-light); padding-left: 25px;">
        `;

        logs.forEach(log => {
            const logStatus = log.new_status || log.status_changed_to;
            const noteBgColor = logStatus === 'rejected' ? '#fef2f2' : '#ffffff';
            const noteBorderColor = logStatus === 'rejected' ? '#fca5a5' : 'var(--border-light)';

            html += `
                <div style="position: relative; margin-bottom: 30px;">
                    <div style="position: absolute; left: -32px; top: 0; width: 12px; height: 12px; background: ${logStatus === 'rejected' ? 'var(--danger)' : 'var(--secondary)'}; border-radius: 50%; border: 3px solid #ffffff; box-shadow: 0 0 0 1px var(--border-light);"></div>
                    
                    <div style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 5px;">📅 ${Utils.formatDateThai ? Utils.formatDateThai(log.created_at) : log.created_at}</div>
                    
                    <div style="font-weight: 500; margin-bottom: 10px; color: var(--text-main);">
                        อัปเดตสถานะเป็น: ${getStatusHtml(logStatus)}
                    </div>
                    
                    <div style="background: ${noteBgColor}; padding: 15px; border-radius: 6px; border: 1px solid ${noteBorderColor}; color: var(--text-main); font-size: 0.95rem; line-height: 1.5;">
                        💬 <strong>ข้อความชี้แจง:</strong> ${log.note || 'ไม่มีข้อความชี้แจงเพิ่มเติม'}
                    </div>
            `;
            
            if (log.attached_image || log.resolved_image) {
                const imgPath = log.attached_image || log.resolved_image;
                html += `<div style="margin-top: 15px;"><img src="http://localhost:8000${imgPath}" style="max-width: 100%; max-height: 250px; border-radius: 6px; border: 1px solid var(--border-light);"></div>`;
            }
            
            html += `</div>`;
        });

        html += `</div>`;
        resultArea.innerHTML = html;

    } catch (error) {
        if (error.response && error.response.status === 404) {
            resultArea.innerHTML = '<div style="color: var(--danger); text-align: center; padding: 15px; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px;">❌ ไม่พบข้อมูล! โปรดตรวจสอบรหัส Tracking อ้างอิงอีกครั้ง</div>';
        } else {
            resultArea.innerHTML = '<div style="color: var(--warning); text-align: center; padding: 15px; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px;">⚠️ เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์</div>';
        }
    }
}