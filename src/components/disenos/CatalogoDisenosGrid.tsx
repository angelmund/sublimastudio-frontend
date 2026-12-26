import { Pencil, Trash2 } from 'lucide-react';
import SearchableSelect from '@/components/ui/SearchableSelect';
import type { Diseno } from '@/lib/api/disenos';

interface OpcionSelect {
  value: number;
  label: string;
}

interface CatalogoDisenosGridProps {
  disenos: Diseno[];
  cargando: boolean;
  opcionesCat: OpcionSelect[];
  opcionesTemp: OpcionSelect[];
  filtroCategoria: string;
  filtroTemporada: string;
  onChangeCategoria: (value: string) => void;
  onChangeTemporada: (value: string) => void;
  onEditar: (diseno: Diseno) => void;
  onEliminar: (diseno: Diseno) => void;
}

export default function CatalogoDisenosGrid({
  disenos,
  cargando,
  opcionesCat,
  opcionesTemp,
  filtroCategoria,
  filtroTemporada,
  onChangeCategoria,
  onChangeTemporada,
  onEditar,
  onEliminar,
}: CatalogoDisenosGridProps) {
  return (
    <div className="space-y-4 rounded-2xl border border-ink-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 pb-3">
        <span className="text-xs font-semibold uppercase tracking-wide text-ink-400">
          Mostrando {disenos.length} diseño(s)
        </span>

        <div className="flex w-full gap-2 sm:w-auto">
          <div className="w-1/2 sm:w-48">
            <SearchableSelect
              options={opcionesCat}
              value={filtroCategoria}
              onChange={onChangeCategoria}
              placeholder="Categoría"
              searchPlaceholder="Filtrar..."
            />
          </div>
          <div className="w-1/2 sm:w-48">
            <SearchableSelect
              options={opcionesTemp}
              value={filtroTemporada}
              onChange={onChangeTemporada}
              placeholder="Temporada"
              searchPlaceholder="Filtrar..."
            />
          </div>
        </div>
      </div>

      {cargando ? (
        <p className="py-12 text-center text-sm text-ink-400">Cargando diseños...</p>
      ) : disenos.length === 0 ? (
        <p className="py-12 text-center text-sm text-ink-400">
          No hay diseños para los filtros seleccionados.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7">
          {disenos.map((d) => (
            <div
              key={d.id}
              className="group relative flex flex-col overflow-hidden rounded-xl border border-ink-200 bg-white transition-shadow hover:shadow-md"
            >
              <div className="absolute right-1.5 top-1.5 z-10 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                <button
                  type="button"
                  onClick={() => onEditar(d)}
                  className="cursor-pointer rounded-lg bg-white/95 p-1.5 text-ink-600 shadow hover:text-ink-900"
                  title="Editar"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onEliminar(d)}
                  className="cursor-pointer rounded-lg bg-white/95 p-1.5 text-red-500 shadow hover:bg-red-50"
                  title="Eliminar"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="aspect-square w-full bg-slate-50 p-2">
                <img
                  src={d.imagen_url}
                  alt={d.nombre}
                  loading="lazy"
                  className="h-full w-full object-contain"
                />
              </div>

              <div className="border-t border-ink-100 px-2.5 py-2">
                <p className="truncate text-xs font-semibold text-ink-900" title={d.nombre}>
                  {d.nombre}
                </p>
                <p className="truncate text-[10px] text-ink-400">
                  {d.categoria_nombre}
                  {d.temporada_nombre ? ` · ${d.temporada_nombre}` : ''}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}