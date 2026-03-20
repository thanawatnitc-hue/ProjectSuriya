let marker;

async function initPage() {
    try {
        const categories = await API.getCategories();
        const select = document.getElementById('category_id');
        select.innerHTML = '<option value="">-- กรุณาเลือกหมวดหมู่ --</option>';
        categories.forEach(cat => {
            select.innerHTML += `<option value="${cat.id}">${cat.category_name}</option>`;
        });
    } catch (err) {
        document.getElementById('category_id').innerHTML = '<option value="">โหลดข้อมูลล้มเหลว</option>';
    }

    const map = L.map('map').setView([13.7563, 100.5018], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
    
    marker = L.marker([13.7563, 100.5018], { draggable: true }).addTo(map);
    
    marker.on('dragend', function () {
        const pos = marker.getLatLng();
        document.getElementById('latitude').value = pos.lat;
        document.getElementById('longitude').value = pos.lng;
    });
    
    document.getElementById('latitude').value = 13.7563;
    document.getElementById('longitude').value = 100.5018;
}

document.getElementById('complaintForm').addEventListener('submit', async function(e) {
    e.preventDefault(); 
    
    const btn = document.getElementById('submitBtn');
    btn.disabled = true; 
    btn.innerText = 'กำลังส่งข้อมูล...';

    const formData = new FormData();
    formData.append('reporter_name', document.getElementById('reporter_name').value);
    formData.append('reporter_phone', document.getElementById('reporter_phone').value);
    formData.append('category_id', document.getElementById('category_id').value);
    formData.append('title', document.getElementById('title').value);
    formData.append('description', document.getElementById('description').value);
    formData.append('location_text', document.getElementById('location_text').value);
    formData.append('latitude', document.getElementById('latitude').value);
    formData.append('longitude', document.getElementById('longitude').value);
    
    if (document.getElementById('evidence_image').files[0]) {
        formData.append('evidence_image', document.getElementById('evidence_image').files[0]);
    }

    try {
        const res = await API.submitComplaint(formData);
        
        Swal.fire({
            icon: 'success', 
            title: 'สำเร็จ!',
            html: `รหัสติดตามสถานะของคุณคือ:<br><b style="font-size: 24px; color: var(--primary);">${res.tracking_id}</b>`,
            confirmButtonText: 'รับทราบ',
            confirmButtonColor: '#0f766e'
        }).then(() => window.location.href = 'index.html');
        
    } catch (error) {
        Swal.fire({
            icon: 'error',
            title: 'เกิดข้อผิดพลาด',
            text: 'ไม่สามารถส่งข้อมูลได้',
            confirmButtonColor: '#0f766e'
        });
        btn.disabled = false; 
        btn.innerText = 'ส่งเรื่องร้องเรียน';
    }
});

window.onload = initPage;