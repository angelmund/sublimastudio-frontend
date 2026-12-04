import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Check, Layers, ShoppingBag } from 'lucide-react';
import { getTemporadas, getDisenos, type Diseno, type Temporada } from '@/lib/api';
import { getArticulos3D, type Articulo3D } from '@/lib/api/articulos3d';
import Button from '@/components/ui/Button';

export default function CatalogoDisenos3D() {
  const navigate = useNavigate();

  const [articulos, setArticulos] = useState<Articulo3D[]>([]);
  const [articuloActivo, setArticuloActivo] = useState<Articulo3D | null>(null);
  const [temporadas, setTemporadas] = useState<Temporada[]>([]);
  const [temporadaActiva, setTemporadaActiva] = useState<string>('todas');
  const [disenos, setDisenos] = useState<Diseno[]>([]);
  const [disenoElegido, setDisenoElegido] = useState<Diseno | null>(null);
  const [cargandoInicial, setCargandoInicial] = useState(true);
  const [cargandoDisenos, setCargandoDisenos] = useState(false);

  // 1. Cargar artículos 3D y temporadas al montar
  useEffect(() => {
    let montado = true;
    (async () => {
      try {
        setCargandoInicial(true);
        const [resArts, resTemps] = await Promise.all([
          getArticulos3D(),
          getTemporadas(),
        ]);
        if (!montado) return;
        setArticulos(resArts);
        setArticuloActivo(resArts[0] ?? null);
        setTemporadas(resTemps);
      } catch (err) {
        console.error('Error inicializando catálogo 3D:', err);
      } finally {
        if (montado) setCargandoInicial(false);
      }
    })();
    return () => { montado = false; };
  }, []);

  // 2. Cargar diseños cada vez que cambia el artículo (su categoria_id real)
  useEffect(() => {
    if (!articuloActivo) return;
    let montado = true;

    (async () => {
      try {
        setCargandoDisenos(true);
        const resDisenos = await getDisenos({
          categoria_id: articuloActivo.categoria_id,
        });
        if (!montado) return;
        setDisenos(resDisenos);
        setDisenoElegido(resDisenos[0] ?? null);
      } catch (err) {
        console.error('Error cargando diseños:', err);
      } finally {
        if (montado) setCargandoDisenos(false);
      }
    })();

    return () => { montado = false; };
  }, [articuloActivo]);

  const disenosFiltrados = useMemo(() => {
    if (temporadaActiva === 'todas') return disenos;
    return disenos.filter(
      (d) =>
        d.temporada_slug === temporadaActiva ||
        d.temporada_id?.toString() === temporadaActiva
    );
  }, [disenos, temporadaActiva]);

  useEffect(() => {
    if (!disenosFiltrados.length) {
      setDisenoElegido(null);
      return;
    }
    const sigueVisible = disenoElegido
      ? disenosFiltrados.some((d) => d.id === disenoElegido.id)
      : false;

    if (!sigueVisible) {
      setDisenoElegido(disenosFiltrados[0]);
    }
  }, [disenosFiltrados, disenoElegido]);

  const handleUsarDiseno = () => {
    if (!articuloActivo || !disenoElegido) return;
    navigate(`/personalizar?articulo_id=${articuloActivo.id}&diseno_id=${disenoElegido.id}`);
  };

  return (
    <div className="container-page py-10">
      {/* Encabezado */}
      <div className="flex flex-col justify-between gap-4 border-b border-ink-100 pb-6 md:flex-row md:items-end">
        <div>
          <h1 className="mt-2 text-3xl font-bold text-ink-900 sm:text-4xl">
            Elige tu diseño y véelo en 3D
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            Selecciona el artículo, filtra por temporada y prueba cualquier diseño de nuestro catálogo antes de pedir.
          </p>
        </div>

        {/* Selector dinámico desde tabla `articulos` */}
        <div className="flex flex-wrap gap-2 rounded-2xl bg-ink-100/80 p-1.5">
          {articulos.map((art) => {
            const activa = articuloActivo?.id === art.id;
            return (
              <button
                key={art.id}
                type="button"
                onClick={() => {
                  setArticuloActivo(art);
                  setTemporadaActiva('todas');
                }}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                  activa
                    ? 'bg-white text-ink-900 shadow-sm'
                    : 'text-ink-600 hover:text-ink-900'
                }`}
              >
                {art.nombre}
              </button>
            );
          })}
        </div>
      </div>

      {/* Filtro de Temporadas */}
      <div className="mt-6">
        <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-500">
          <Calendar className="h-4 w-4 text-flame-600" />
          Temporadas y Ocasiones
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTemporadaActiva('todas')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
              temporadaActiva === 'todas'
                ? 'bg-ink-950 text-white'
                : 'bg-ink-100 text-ink-600 hover:bg-ink-200'
            }`}
          >
            Todas las temporadas
          </button>

          {temporadas.map((t) => {
            const identificador = t.slug || t.id.toString();
            const activa =
              temporadaActiva === t.slug || temporadaActiva === t.id.toString();

            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTemporadaActiva(identificador)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                  activa
                    ? 'bg-flame-600 text-white shadow-sm shadow-flame-600/25'
                    : 'bg-ink-100 text-ink-600 hover:bg-ink-200'
                }`}
              >
                {t.nombre}
              </button>
            );
          })}
        </div>
      </div>

      {/* Visor 3D + Galería */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="sticky top-24 rounded-3xl border border-ink-100 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-700">
                <Layers className="h-4 w-4 text-flame-600" />
                {articuloActivo?.nombre ?? 'Cargando...'}
              </span>
              {articuloActivo && (
                <span className="text-xs font-bold text-flame-600">
                  ${articuloActivo.precio_final.toFixed(2)} MXN
                </span>
              )}
            </div>

            {/* Aquí conectas tu <VisorProducto3D modelo={articuloActivo?.modelo_3d} texturaUrl={disenoElegido?.imagen_url ?? null} /> */}
            <div className="flex aspect-square w-full flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-ink-50 to-ink-100/60 p-6 text-center">
              {disenoElegido ? (
                <img
                  src={disenoElegido.imagen_url}
                  alt={disenoElegido.nombre}
                  className="h-44 w-44 rounded-2xl object-cover shadow-md ring-4 ring-white"
                />
              ) : (
                <p className="text-sm text-ink-500">
                  Selecciona un diseño para previsualizarlo.
                </p>
              )}
            </div>

            <div className="mt-5 flex items-center justify-between gap-4 border-t border-ink-100 pt-4">
              <div className="text-xs text-ink-500">
                {disenoElegido?.temporada_nombre
                  ? `Colección: ${disenoElegido.temporada_nombre}`
                  : 'Diseño de catálogo general'}
              </div>
              <Button
                variant="primary"
                size="md"
                icon={<ShoppingBag className="h-4 w-4" />}
                disabled={!disenoElegido || !articuloActivo}
                onClick={handleUsarDiseno}
              >
                Usar este diseño
              </Button>
            </div>
          </div>
        </div>

        {/* Galería */}
        <div className="lg:col-span-6">
          <div className="rounded-3xl border border-ink-100 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-ink-800">
                Diseños disponibles ({disenosFiltrados.length})
              </h2>
            </div>

            {cargandoInicial || cargandoDisenos ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="aspect-square animate-pulse rounded-2xl bg-ink-100" />
                ))}
              </div>
            ) : disenosFiltrados.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-ink-200 p-10 text-center text-sm text-ink-500">
                No hay diseños cargados para esta temporada en {articuloActivo?.nombre}.
              </div>
            ) : (
              <div className="grid max-h-[540px] grid-cols-2 gap-4 overflow-y-auto pr-1 sm:grid-cols-3">
                {disenosFiltrados.map((d) => {
                  const seleccionado = disenoElegido?.id === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDisenoElegido(d)}
                      className={`group relative flex flex-col rounded-2xl border-2 p-2 text-left transition-all ${
                        seleccionado
                          ? 'border-flame-600 bg-flame-50/30 shadow-sm'
                          : 'border-ink-100 bg-white hover:border-ink-300'
                      }`}
                    >
                      <div className="aspect-square w-full overflow-hidden rounded-xl bg-ink-50">
                        <img
                          src={d.imagen_url}
                          alt={d.nombre}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <span className="mt-2 truncate text-xs font-semibold text-ink-800">
                        {d.nombre}
                      </span>
                      {d.temporada_nombre && (
                        <span className="mt-0.5 truncate text-[10px] font-medium text-flame-600">
                          {d.temporada_nombre}
                        </span>
                      )}

                      {seleccionado && (
                        <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-flame-600 text-white shadow">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}