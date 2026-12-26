import axios from 'axios';

export function getApiErrorMessage(
  err: unknown,
  fallback = 'Ocurrió un error al conectar con el servidor.'
): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data;

    // 1. Si Laravel manda errores de validación (422), toma el primero
    if (data?.errors && typeof data.errors === 'object') {
      const firstError = Object.values(data.errors)[0];
      if (Array.isArray(firstError) && firstError.length > 0) {
        return String(firstError[0]);
      }
    }

    // 2. Si el backend manda un mensaje directo (403, 401, 404, 413, 429, 500, etc.)
    if (data?.message && typeof data.message === 'string') {
      return data.message;
    }

    // 3. Si es un error de red (sin respuesta del servidor)
    if (err.code === 'ERR_NETWORK' || err.message === 'Network Error') {
      return 'Error de red: no se pudo conectar con el servidor.';
    }
  }

  return fallback;
}

export function getValidationErrors(err: unknown): Record<string, string> {
  if (!axios.isAxiosError(err)) return {};

  const errors = err.response?.data?.errors;
  if (!errors || typeof errors !== 'object') return {};

  const result: Record<string, string> = {};
  Object.keys(errors).forEach((campo) => {
    const msgs = errors[campo];
    if (Array.isArray(msgs) && msgs.length > 0) {
      result[campo] = String(msgs[0]);
    }
  });

  return result;
}