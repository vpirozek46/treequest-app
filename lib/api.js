import axios from 'axios';

const API_URL = 'https://treequest-backend.vercel.app';

const api = axios.create({ baseURL: API_URL });

export default api;