require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const db = require('./config/db'); 
const apiRoutes = require('./routes/api');

const app = express();
app.use(cors()); 
app.use(express.json()); 
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api', apiRoutes); 

app.use((req, res) => {
    res.status(404).json({ error: '❌ ไม่พบ API ที่เรียกใช้งาน' });
});

const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
    console.log(`\n=========================================`);
    console.log(`🚀 เซิร์ฟเวอร์รันแล้วที่พอร์ต: ${PORT}`);
    console.log(`👉 ทดสอบ API: http://localhost:${PORT}/api/status`);
    console.log(`=========================================\n`);
});