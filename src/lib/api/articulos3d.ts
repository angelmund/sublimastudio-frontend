import api from './client';

export type TipoModelo3D = 'taza-11oz' | 'termo-20oz' | 'lamina-aluminio';

export interface MedidaOpcion {
  id: number;
  nombre: string;
}

export interface Articulo3D {
  id: number;
  nombre: string;
  descripcion: string | null;
  precio_base: number;
  precio_descuento: number | null;
  precio_final: number;
  stock: number | null;
  categoria_id: number;
  categoria_nombre: string;
  modelo_3d: TipoModelo3D;
  medidas: MedidaOpcion[];
}

export async function getArticulos3D(): Promise<Articulo3D[]> {
  const { data } = await api.get('/api/v1/articulos-3d');
  return data;
}