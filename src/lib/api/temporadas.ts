import api from './client';

export interface Temporada {
  id: number;
  nombre: string;
  slug: string;
  activo: boolean;
}

// ==========================================
// RUTAS PÚBLICAS (No requieren autenticación)
// ==========================================
export async function getTemporadas(): Promise<Temporada[]> {
  const { data } = await api.get('/api/v1/temporadas');

  return data.map((t: any) => ({
    id: t.id,
    nombre: t.nombre,
    slug: t.slug || t.id.toString(),
    activo: t.activo ?? true,
  }));
}

// ==========================================
// RUTAS ADMIN (Protegidas por Sanctum)
// ==========================================
export async function crearTemporada(payload: {
  nombre: string;
  slug?: string;
  activo?: boolean;
}): Promise<any> {
  const { data } = await api.post('/api/v1/admin/temporadas', payload);
  return data;
}

export async function actualizarTemporada(
  id: number,
  payload: { nombre?: string; slug?: string; activo?: boolean }
): Promise<any> {
  const { data } = await api.put(`/api/v1/admin/temporadas/${id}`, payload);
  return data;
}