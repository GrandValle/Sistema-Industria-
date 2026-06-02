import axios from 'axios';

export const api = axios.create({
  // 1. Verifique se o seu BACK-END realmente usa o prefixo /api em todas as rotas
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://192.168.250.235:3333/api',
});

api.interceptors.request.use((config) => {
  // 2. BUSQUE NO LOCALSTORAGE (onde o login está salvando)
  // Se preferir usar Cookies, terá que mudar o seu src/app/auth/login/page.tsx também.
  const token = typeof window !== 'undefined' ? localStorage.getItem('@Industria:Token') : null;

  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});