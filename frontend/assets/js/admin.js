const token = localStorage.getItem('admin_token');
let allComplaints = []; 
let selectedComplaintId = null; 
let detailMap = null; 

if (!token) {
    window.location.href = 'login.html';
} else {
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
}

function logout() {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    window.location.href = 'login.html';
}

const adminUser = JSON.parse(localStorage.getItem('admin_user'));
if (adminUser) {
    document.getElementById('adminName').innerText = adminUser.username;
}

async function loadData() {
    const listContainer = document.getElementById('listContainer');
    try {
        const res = await axios.get(`${CONFIG.API_URL}/admin/complaints`);
        allComplaints = res.data; 

        if (allComplaints.length === 0) {
            listContainer.innerHTML = '<div style="text-align: center; padding: 30px; color: var(--text-muted);">🎉 ไม่มีเรื่องร้องเรียนคงค้าง</div>';
            return;
        }

        renderComplaintsList(allComplaints);

    } catch (error) {
        console.error(error);
        if (error.response && (error.response.status === 401 || error.response.status === 403)) {
            Swal.fire({ title: 'เซสชันหมดอายุ', text: 'กรุณาเข้าสู่ระบบใหม่', icon: 'warning' }).then(() => logout());
        } else {
            listContainer.innerHTML = '<div style="text-align: center; padding: 30px; color: var(--danger);">❌ ไม่สามารถโหลดข้อมูลได้</div>';
        }
    }
}

function renderComplaintsList(data) {
    const listContainer = document.getElementById('listContainer');
    let html = '';
    
    data.forEach(item => {

        let statusBadgeHtml = getFormalStatusBadge(item.status);

        html += `
            <div class="complaint-card ${selectedComplaintId === item.id ? 'active' : ''}" onclick="selectComplaint(${item.id})">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span class="card-id">${item.tracking_id}</span>
                    <span class="card-date">${Utils.formatDateThai(item.created_at)}</span>
                </div>
                <div class="card-title">${item.title}</div>
                <div class="card-location">📍 ${item.location_text || item.location}</div>
                <div style="margin-top: 8px;">${statusBadgeHtml}</div>
            </div>
        `;
    });
    
    listContainer.innerHTML = html;
}
function filterComplaints() {
    const keyword = document.getElementById('searchInput').value.toLowerCase();
    const status = document.getElementById('statusFilter').value;
    
    const filteredData = allComplaints.filter(item => {
        const matchesKeyword = item.tracking_id.toLowerCase().includes(keyword) || item.title.toLowerCase().includes(keyword);
        const matchesStatus = status === 'all' || item.status === status;
        return matchesKeyword && matchesStatus;
    });
    
    renderComplaintsList(filteredData);
}

function selectComplaint(id) {
    selectedComplaintId = id;
    
    filterComplaints();
    
    document.getElementById('placeholderView').style.display = 'none';
    const detailView = document.getElementById('detailView');
    detailView.style.display = 'block';
    
    if (detailMap) {
        detailMap.remove();
        detailMap = null;
    }
    
    document.getElementById('detailPane').scrollTop = 0;

    renderComplaintDetail(id);
}

async function renderComplaintDetail(id) {
    const item = allComplaints.find(c => c.id === id);
    if (!item) return;

    const idBadge = document.getElementById('detailTrackingId');
    idBadge.innerText = item.tracking_id;
    idBadge.className = `status-badge ${item.status}`;
    idBadge.innerText += ` | ${getFormalStatusText(item.status)}`;

    document.getElementById('detailTitle').innerText = item.title;
    document.getElementById('detailCreatedAt').innerText = Utils.formatDateThai(item.created_at);
    document.getElementById('detailReporterName').innerText = item.reporter_name;
    document.getElementById('detailReporterPhone').innerText = item.reporter_phone || 'ไม่ระบุ';
    document.getElementById('detailReporterPhone').href = `tel:${item.reporter_phone}`;
    document.getElementById('detailLocationText').innerText = item.location_text || item.location;
    document.getElementById('detailCategoryName').innerText = item.category_name || 'ไม่ระบุ';
    document.getElementById('detailDescription').innerText = item.description || '-';

    const evidenceContainer = document.getElementById('evidenceImageContainer');
    if (item.evidence_image) {
        evidenceContainer.innerHTML = `<img src="http://localhost:8000${item.evidence_image}" alt="หลักฐาน" onclick="Utils.previewImage('http://localhost:8000${item.evidence_image}')" style="cursor: pointer;">`;
    } else {
        evidenceContainer.innerHTML = '<div style="padding: 15px; text-align: center; color: var(--text-muted); background: #f8fafc; border-radius: 6px;">🚫 ไม่มีรูปภาพ</div>';
    }

    const resolvedArea = document.getElementById('resolvedImageArea');
    resolvedArea.style.display = 'none';
    if (item.latitude && item.longitude) {
        detailMap = L.map('map-detail').setView([item.latitude, item.longitude], 15);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors'
        }).addTo(detailMap);

        L.marker([item.latitude, item.longitude]).addTo(detailMap)
            .bindPopup(`<strong>จุดเกิดเหตุ:</strong><br>${item.tracking_id}`).openPopup();
    } else {
        document.getElementById('map-detail').innerHTML = '<div style="display: flex; align-items: center; justify-content: center; height: 100%; background: #f1f5f9; color: var(--text-muted);">🚫 เรื่องนี้ไม่ระบุพิกัดในแผนที่</div>';
    }

    loadTimeline(id);
}

async function loadTimeline(complaintId) {
    const container = document.getElementById('timelineContainer');
    container.innerHTML = '<div style="color: var(--text-muted);">⏳ กำลังโหลดประวัติ...</div>';
    
    try {
        const res = await axios.get(`${CONFIG.API_URL}/track/${complaintId}`); // ใช้ API Track ที่ประชาชนใช้
        const { logs } = res.data;

        if (logs.length === 0) {
            container.innerHTML = '<div style="color: var(--text-muted);">ไม่มีประวัติการดำเนินการ</div>';
            return;
        }

        let html = '';
        logs.forEach((log, index) => {
            html += `
                <div class="timeline-item ${index === 0 ? 'active' : ''}">
                    <div class="log-date">${Utils.formatDateThai ? Utils.formatDateThai(log.created_at) : log.created_at}</div>
                    <div class="log-action">อัปเดตสถานะ: ${getFormalStatusText(log.new_status || log.status_changed_to)}</div>
                    <div class="log-note">${log.note || 'ไม่มีข้อความชี้แจง'}</div>
                </div>
            `;
        });
        container.innerHTML = html;

    } catch (error) {
        console.error(error);
        container.innerHTML = '<div style="color: var(--danger);">❌ ไม่สามารถโหลดประวัติได้</div>';
    }
}

async function handleUpdateStatus(newStatus) {
    if (!selectedComplaintId) return;
    
    let modalTitle = '';
    let confirmBtnColor = '';

    if (newStatus === 'in_progress') {
        modalTitle = '🔵 รับเรื่อง / กำลังดำเนินการ';
        confirmBtnColor = '#1e40af';
    } else if (newStatus === 'resolved') {
        modalTitle = '🟢 ปิดงาน / แก้ไขเสร็จสิ้น';
        confirmBtnColor = '#16a34a';
    } else if (newStatus === 'rejected') {
        modalTitle = '🔴 ปฏิเสธเรื่องร้องเรียน';
        confirmBtnColor = '#dc2626';
    }

    let htmlContent = `
        ${newStatus === 'rejected' ? `<div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 6px; padding: 15px; margin-bottom: 15px; color: #991b1b; font-size: 0.9rem;">⚠️ การปฏิเสธเรื่องจะปิดงานทันที โปรดระบุเหตุผลให้ชัดเจน</div>` : ''}
        
        <div style="text-align: left; margin-bottom: 8px; font-weight: 500;">ข้อความชี้แจงถึงประชาชน (จำเป็น):</div>
        <textarea id="swal-note" placeholder="พิมพ์ข้อความชี้แจงที่นี่..." style="width: 100%; padding: 12px; margin-bottom: 15px; border-radius: 6px; border: 1px solid ${newStatus === 'rejected' ? '#fca5a5' : '#cbd5e1'}; outline: none; font-family: inherit;" rows="3"></textarea>
        
        <div style="text-align: left; margin-bottom: 8px; font-weight: 500;">📸 แนบรูปภาพประกอบ (ถ้ามี):</div>
        <input type="file" id="swal-image" accept="image/*" style="width: 100%; padding: 10px; border: 1px dashed #cbd5e1; border-radius: 6px; background: #f8fafc; cursor: pointer;">
    `;

    const { value: formValues } = await Swal.fire({
        title: modalTitle,
        html: htmlContent,
        focusConfirm: false,
        showCancelButton: true,
        confirmButtonText: 'บันทึกข้อมูล',
        cancelButtonText: 'ยกเลิก',
        confirmButtonColor: confirmBtnColor,
        preConfirm: () => {
            const note = document.getElementById('swal-note').value;
            const imageFile = document.getElementById('swal-image').files[0];

            if (!note.trim()) {
                Swal.showValidationMessage('กรุณากรอกข้อความชี้แจงด้วยครับ!');
                return false;
            }
            return { note, imageFile };
        }
    });

    if (formValues) {
        const formData = new FormData();
        formData.append('status', newStatus);
        formData.append('note', formValues.note);
        if (formValues.imageFile) {
            formData.append('resolved_image', formValues.imageFile); 
        }

        try {
            Swal.fire({ title: 'กำลังบันทึกข้อมูล...', allowOutsideClick: false, didOpen: () => { Swal.showLoading() } });

            await axios.put(`${CONFIG.API_URL}/admin/complaints/${selectedComplaintId}/status`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            Swal.fire({ title: 'สำเร็จ!', text: 'บันทึกการทำงานและรูปภาพเรียบร้อย', icon: 'success', confirmButtonColor: 'var(--primary)' });
            
            await loadData();
            renderComplaintDetail(selectedComplaintId); 

        } catch (error) {
            console.error(error);
            Swal.fire({ title: 'ผิดพลาด', text: 'ไม่สามารถบันทึกข้อมูลได้', icon: 'error' });
        }
    }
}

async function updateComplaintStatus(id, status, note) {
    try {
        Swal.fire({ title: 'กำลังบันทึกข้อมูล...', allowOutsideClick: false, didOpen: () => { Swal.showLoading() } });

        await axios.put(`${CONFIG.API_URL}/admin/complaints/${id}/status`, {
            status: status,
            note: note
        });

        Swal.fire({ title: 'สำเร็จ!', text: 'อัปเดตงานเรียบร้อยแล้ว', icon: 'success', confirmButtonColor: 'var(--primary)' });
        
        await loadData();
        renderComplaintDetail(id); 

    } catch (error) {
        console.error(error);
        Swal.fire({ title: 'ผิดพลาด', text: 'ไม่สามารถบันทึกข้อมูลได้', icon: 'error' });
    }
}

function getFormalStatusBadge(status) {
    let text = getFormalStatusText(status);
    return `<span class="status-badge ${status}">${text}</span>`;
}

function getFormalStatusText(status) {
    switch (status) {
        case 'pending': return 'รอดำเนินการ';
        case 'in_progress': return 'กำลังแก้ไข';
        case 'resolved': return 'เสร็จสิ้น';
        case 'rejected': return 'ปฏิเสธเรื่อง';
        default: return status;
    }
}
async function deleteComplaint() {
    if (!selectedComplaintId) return;
    const result = await Swal.fire({
        title: 'ยืนยันการลบข้อมูล?',
        text: "หากลบทิ้งแล้วจะไม่สามารถกู้คืนได้ และประวัติทั้งหมดจะหายไป!",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#dc2626',
        cancelButtonColor: '#64748b',
        confirmButtonText: 'ใช่, ลบทิ้งเลย!',
        cancelButtonText: 'ยกเลิก'
    });

    if (result.isConfirmed) {
        try {
            Swal.fire({ title: 'กำลังลบข้อมูล...', allowOutsideClick: false, didOpen: () => { Swal.showLoading() } });

            await axios.delete(`${CONFIG.API_URL}/admin/complaints/${selectedComplaintId}`);

            Swal.fire({ title: 'ลบสำเร็จ!', text: 'ข้อมูลถูกลบออกจากระบบแล้ว', icon: 'success', confirmButtonColor: 'var(--primary)' });

            selectedComplaintId = null;
            document.getElementById('detailView').style.display = 'none';
            document.getElementById('placeholderView').style.display = 'flex';
            loadData();

        } catch (error) {
            console.error(error);
            Swal.fire({ title: 'ผิดพลาด', text: 'ไม่สามารถลบข้อมูลได้', icon: 'error' });
        }
    }
}
window.onload = loadData;