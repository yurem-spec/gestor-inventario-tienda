
const API_URL = 'http://localhost:3000/api';

export const api = async (endpoint, options = {}) => {
  const token = localStorage.getItem('token');

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('usuario');
      window.location.href = '/login';

      throw new Error('Tu sesion ha expirado. Inicia sesion nuevamente.');
    }

    if (!response.ok) {
      throw new Error(
        data.mensaje ||
        data.message ||
        'Error al comunicarse con el servidor'
      );
    }

    return data;
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error('No se pudo conectar con el servidor.');
    }

    throw error;
  }
};
