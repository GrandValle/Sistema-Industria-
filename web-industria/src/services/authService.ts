import { api } from './api';

interface LoginResponse {
  token: string;
  user: {
    id: number;
    nmUsuario: string;
    role: 'ADMIN' | 'OPERADOR';
  };
}

export const authService = {
  login: async (email: string, senha: string): Promise<LoginResponse> => {
    try {
      // Ajuste a rota '/auth/login' se no seu Node.js for diferente
      const response = await api.post('/auth/login', { email, senha });
      return response.data;
    } catch (error) {
      console.error("Erro na tentativa de login:", error);
      throw error;
    }
  }
};