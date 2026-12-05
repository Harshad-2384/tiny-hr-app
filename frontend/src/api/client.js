import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

// Pull the server's error message out of any failed request
export const errMsg = (e) => e?.response?.data?.message || e.message || 'Something went wrong';

export default api;
