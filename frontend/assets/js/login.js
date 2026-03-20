document.getElementById('loginForm').addEventListener('submit', async function(e) {
    e.preventDefault(); 
    
    const btn = document.getElementById('loginBtn');
    btn.disabled = true;
    btn.innerText = 'กำลังตรวจสอบ...';

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    try {
        const res = await axios.post(`${CONFIG.API_URL}/login`, { username, password });
        
        localStorage.setItem('admin_token', res.data.token);
        localStorage.setItem('admin_user', JSON.stringify(res.data.user));

        window.location.href = 'admin.html';
        
    } catch (error) {
        Swal.fire({
            icon: 'error',
            title: 'เข้าสู่ระบบล้มเหลว',
            text: 'ชื่อผู้ใช้งาน หรือ รหัสผ่านไม่ถูกต้อง!',
            confirmButtonColor: '#0f766e'
        });
        btn.disabled = false;
        btn.innerText = 'เข้าสู่ระบบ';
    }
});