const API = {

    getCategories: async () => {
        try {
            const response = await axios.get(`${CONFIG.API_URL}/categories`);
            return response.data;
        } catch (error) {
            console.error('Error fetching categories:', error);
            throw error;
        }
    },
    
    submitComplaint: async (formData) => {
        try {
            const response = await axios.post(`${CONFIG.API_URL}/complaints`, formData);
            return response.data;
        } catch (error) {
            console.error('Error submitting complaint:', error);
            throw error;
        }
    }

    
};