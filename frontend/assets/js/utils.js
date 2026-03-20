const Utils = {
    formatDateThai: (dateString) => {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleDateString('th-TH', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    },

    getStatusBadge: (status) => {
        const statusMap = {
            'pending': { text: 'รอดำเนินการ', color: '#d97706', bg: '#fef3c7' },
            'in_progress': { text: 'กำลังแก้ไข', color: '#2563eb', bg: '#dbeafe' },
            'resolved': { text: 'เสร็จสิ้น', color: '#059669', bg: '#d1fae5' }
        };
        const s = statusMap[status] || statusMap['pending'];
        return `<span style="color: ${s.color}; background: ${s.bg}; padding: 4px 10px; border-radius: 12px; font-size: 13px; font-weight: 600;">${s.text}</span>`;
    }
};