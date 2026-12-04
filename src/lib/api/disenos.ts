import api from './client';

export interface Diseno {
  id: number;
  nombre: string;
  imagen_url: string;
  categoria_id: number;
  categoria_nombre?: string;
  temporada_id: number | null;
  temporada_nombre?: string | null;
  temporada_slug?: string | null;
}

export interface FiltrosDiseno {
  categoria_id?: number | string;
  temporada_id?: number | string;
  temporada?: string;
}

function normalizarDiseno(d: any): Diseno {
  const rawImg = d.imagen_url || d.imagen;
  const baseUrl = (
    api.defaults.baseURL ||
    import.meta.env.VITE_API_URL ||
    'http://127.0.0.1:8000'
  ).replace(/\/$/, '');

  const imagenUrl = rawImg
    ? rawImg.startsWith('http')
      ? rawImg
      : `${baseUrl}/storage/${rawImg.replace(/^\/?(storage\/)?/, '')}`
    : '';

  return {
    id: d.id,
    nombre: d.nombre,
    imagen_url: imagenUrl,
    categoria_id: Number(d.categoria?.id ?? d.categoria_id),
    categoria_nombre: d.categoria?.nombre ?? d.categoria_nombre,
    temporada_id:
      d.temporada?.id !== undefined || d.temporada_id !== undefined
        ? Number(d.temporada?.id ?? d.temporada_id) || null
        : null,
    temporada_nombre: d.temporada?.nombre ?? d.temporada_nombre ?? null,
    temporada_slug: d.temporada?.slug ?? d.temporada_slug ?? null,
  };
}

// ==========================================
// RUTAS PÚBLICAS (No requieren autenticación)
// ==========================================
export async function getDisenos(filtros: FiltrosDiseno = {}): Promise<Diseno[]> {
  const params: Record<string, string | number> = {};

  if (filtros.categoria_id !== undefined && filtros.categoria_id !== '') {
    params.categoria_id = filtros.categoria_id;
  }
  if (filtros.temporada_id !== undefined && filtros.temporada_id !== '') {
    params.temporada_id = filtros.temporada_id;
  }
  if (filtros.temporada && filtros.temporada !== 'todas') {
    params.temporada = filtros.temporada;
  }

  const { data } = await api.get('/api/v1/disenos', { params });
  return data.map(normalizarDiseno);
}

// ==========================================
// RUTAS ADMIN (Protegidas por Sanctum)
// ==========================================
export async function crearDiseno(formData: FormData): Promise<any> {
  const { data } = await api.post('/api/v1/admin/disenos', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function eliminarDiseno(id: number): Promise<boolean> {
  await api.delete(`/api/v1/admin/disenos/${id}`);
  return true;
}