import { useState, useRef, useEffect, DragEvent, ChangeEvent } from 'react';
import {
  UploadCloud,
  X,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  Pencil,
  Trash2,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import SearchableSelect from '@/components/ui/SearchableSelect';
import api from '@/lib/api/client';
import {
  Diseno,
  getDisenos,
  crearDiseno,
  actualizarDiseno,
  eliminarDiseno,
} from '@/lib/api/disenos';

interface Opcion {
  id: number;
  nombre: string;
}

interface ArchivoCola {
  id: string;
  file: File;
  preview: string;
  nombre: string;
}

interface FalloSubida {
  archivoOriginal: string;
  motivo: string;
}

const formatearNombreInicial = (filename: string) =>
  filename
    .replace(/\.[^/.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (l) => l.toUpperCase())
    .trim();

export default function SubirDisenos() {
  const inputRef = useRef<HTMLInputElement>(null);

  // Visibilidad del panel de subida
  const [mostrarSubida, setMostrarSubida] = useState(false);

  // Catálogos
  const [categorias, setCategorias] = useState<Opcion[]>([]);
  const [temporadas, setTemporadas] = useState<Opcion[]>([]);

  // Estado de subida
  const [categoriaId, setCategoriaId] = useState<string>('');
  const [temporadaId, setTemporadaId] = useState<string>('');
  const [cola, setCola] = useState<ArchivoCola[]>([]);
  const [arrastrando, setArrastrando] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [progreso, setProgreso] = useState<{ actual: number; total: number } | null>(null);
  const [resumen, setResumen] = useState<{
    exitosas: number;
    fallidas: FalloSubida[];
  } | null>(null);

  // Estado del listado (CRUD)
  const [disenos, setDisenos] = useState<Diseno[]>([]);
  const [cargandoLista, setCargandoLista] = useState(false);
  const [filtroCategoria, setFiltroCategoria] = useState<string>('');
  const [filtroTemporada, setFiltroTemporada] = useState<string>('');

  // Modal de edición
  const [editando, setEditando] = useState<Diseno | null>(null);
  const [editNombre, setEditNombre] = useState('');
  const [editCategoriaId, setEditCategoriaId] = useState('');
  const [editTemporadaId, setEditTemporadaId] = useState('');
  const [editImagen, setEditImagen] = useState<File | null>(null);
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);

  const cargarDisenos = async () => {
    setCargandoLista(true);
    try {
      const data = await getDisenos({
        categoria_id: filtroCategoria || undefined,
        temporada_id: filtroTemporada || undefined,
      });
      setDisenos(data);
    } finally {
      setCargandoLista(false);
    }
  };

  useEffect(() => {
    const cargarOpciones = async () => {
      const [resCat, resTemp] = await Promise.all([
        api.get('/api/v1/categorias'),
        api.get('/api/v1/temporadas'),
      ]);
      setCategorias(Array.isArray(resCat.data) ? resCat.data : resCat.data.data ?? []);
      setTemporadas(Array.isArray(resTemp.data) ? resTemp.data : resTemp.data.data ?? []);
    };
    cargarOpciones();
  }, []);

  useEffect(() => {
    cargarDisenos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtroCategoria, filtroTemporada]);

  const agregarArchivos = (files: FileList | null) => {
    if (!files) return;
    const validos = Array.from(files).filter((f) =>
      ['image/png', 'image/jpeg', 'image/webp'].includes(f.type)
    );

    const nuevos: ArchivoCola[] = validos.map((file) => ({
      id: `${file.name}-${Date.now()}-${Math.random()}`,
      file,
      preview: URL.createObjectURL(file),
      nombre: formatearNombreInicial(file.name),
    }));

    setCola((prev) => [...prev, ...nuevos]);
    setResumen(null);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setArrastrando(false);
    agregarArchivos(e.dataTransfer.files);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    agregarArchivos(e.target.files);
    if (inputRef.current) inputRef.current.value = '';
  };

  const actualizarNombreCola = (id: string, nombre: string) => {
    setCola((prev) => prev.map((item) => (item.id === id ? { ...item, nombre } : item)));
  };

  const quitarDeCola = (id: string) => {
    setCola((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.preview);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleSubir = async () => {
    if (!categoriaId || cola.length === 0) return;

    setSubiendo(true);
    setResumen(null);
    setProgreso({ actual: 0, total: cola.length });

    let exitosas = 0;
    const fallidas: FalloSubida[] = [];
    const pendientes: ArchivoCola[] = [];

    for (let i = 0; i < cola.length; i++) {
      const item = cola[i];
      setProgreso({ actual: i + 1, total: cola.length });

      try {
        const formData = new FormData();
        formData.append('nombre', item.nombre.trim() || formatearNombreInicial(item.file.name));
        formData.append('imagen', item.file);
        formData.append('categoria_id', String(categoriaId));
        if (temporadaId) {
          formData.append('temporada_id', String(temporadaId));
        }

        await crearDiseno(formData);
        URL.revokeObjectURL(item.preview);
        exitosas++;
      } catch (err: any) {
        const motivo = err?.response?.data?.message || 'Error al guardar la imagen.';
        fallidas.push({ archivoOriginal: item.file.name, motivo });
        pendientes.push(item);
      }
    }

    setCola(pendientes);
    setProgreso(null);
    setSubiendo(false);
    setResumen({ exitosas, fallidas });

    if (exitosas > 0) {
      await cargarDisenos();
    }
  };

  const abrirEdicion = (d: Diseno) => {
    setEditando(d);
    setEditNombre(d.nombre);
    setEditCategoriaId(String(d.categoria_id));
    setEditTemporadaId(d.temporada_id ? String(d.temporada_id) : '');
    setEditImagen(null);
  };

  const handleGuardarEdicion = async () => {
    if (!editando || !editNombre.trim() || !editCategoriaId) return;
    setGuardandoEdicion(true);
    try {
      const formData = new FormData();
      formData.append('nombre', editNombre.trim());
      formData.append('categoria_id', editCategoriaId);
      if (editTemporadaId) {
        formData.append('temporada_id', editTemporadaId);
      }
      if (editImagen) {
        formData.append('imagen', editImagen);
      }

      await actualizarDiseno(editando.id, formData);
      setEditando(null);
      await cargarDisenos();
    } finally {
      setGuardandoEdicion(false);
    }
  };

  const handleEliminar = async (d: Diseno) => {
    if (!window.confirm(`¿Eliminar el diseño "${d.nombre}"?`)) return;
    await eliminarDiseno(d.id);
    setDisenos((prev) => prev.filter((item) => item.id !== d.id));
  };

  const opcionesCat = categorias.map((c) => ({ value: c.id, label: c.nombre }));
  const opcionesTemp = temporadas.map((t) => ({ value: t.id, label: t.nombre }));

  return (
    <div className="space-y-4 p-4 lg:p-6">
      {/* 1. HEADER PRINCIPAL */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-ink-900">
            Catálogo de diseños{' '}
            <span className="font-medium text-ink-400">({disenos.length})</span>
          </h1>
          <p className="text-xs text-ink-500">
            Filtra por categoría o temporada para editar o eliminar.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={mostrarSubida ? <X className="h-4 w-4" /> : <UploadCloud className="h-4 w-4" />}
          onClick={() => setMostrarSubida((prev) => !prev)}
        >
          {mostrarSubida ? 'Cerrar subida' : 'Subir diseños'}
        </Button>
      </div>

      {/* 2. PANEL DE SUBIDA COLAPSABLE Y COMPACTO */}
      {mostrarSubida && (
        <div className="space-y-4 rounded-2xl border border-ink-200 bg-white p-4 shadow-sm">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-3">
              <label className="mb-1 block text-xs font-medium text-ink-700">
                Categoría <span className="text-red-500">*</span>
              </label>
              <SearchableSelect
                options={opcionesCat}
                value={categoriaId}
                onChange={setCategoriaId}
                placeholder="Selecciona..."
                searchPlaceholder="Buscar categoría..."
              />
            </div>

            <div className="lg:col-span-3">
              <label className="mb-1 block text-xs font-medium text-ink-700">
                Temporada
              </label>
              <SearchableSelect
                options={opcionesTemp}
                value={temporadaId}
                onChange={setTemporadaId}
                placeholder="General"
                searchPlaceholder="Buscar temporada..."
              />
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setArrastrando(true);
              }}
              onDragLeave={() => setArrastrando(false)}
              onDrop={handleDrop}
              onClick={() => inputRef.current?.click()}
              className={`flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 text-xs font-medium transition-colors lg:col-span-4 ${
                arrastrando
                  ? 'border-flame-500 bg-flame-50 text-flame-700'
                  : 'border-ink-200 bg-ink-50/50 text-ink-600 hover:border-ink-300'
              }`}
            >
              <UploadCloud className="h-4 w-4 shrink-0 text-flame-600" />
              <span className="truncate">Arrastra imágenes o haz clic (PNG/JPG/WEBP)</span>
              <input
                ref={inputRef}
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            <div className="lg:col-span-2">
              <Button
                variant="primary"
                size="md"
                className="h-10 w-full"
                loading={subiendo}
                disabled={!categoriaId || cola.length === 0}
                onClick={handleSubir}
              >
                {progreso ? `${progreso.actual}/${progreso.total}` : `Subir (${cola.length})`}
              </Button>
            </div>
          </div>

          {/* Cola de imágenes */}
          {cola.length > 0 && (
            <div className="space-y-3 border-t border-ink-100 pt-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-700">
                  <ImageIcon className="h-4 w-4" />
                  {cola.length} imagen(es) en cola
                </span>
                <button
                  type="button"
                  onClick={() => {
                    cola.forEach((item) => URL.revokeObjectURL(item.preview));
                    setCola([]);
                  }}
                  className="text-xs font-medium text-red-500 hover:underline"
                >
                  Vaciar cola
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {cola.map((item) => (
                  <div
                    key={item.id}
                    className="relative flex flex-col gap-1.5 rounded-xl border border-ink-200 bg-white p-2"
                  >
                    <button
                      type="button"
                      onClick={() => quitarDeCola(item.id)}
                      className="absolute right-1.5 top-1.5 rounded-full bg-white/95 p-1 text-ink-500 shadow hover:text-red-600"
                      title="Quitar"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                    <div className="aspect-square w-full rounded-lg bg-ink-50 p-1">
                      <img
                        src={item.preview}
                        alt={item.nombre}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <input
                      type="text"
                      value={item.nombre}
                      onChange={(e) => actualizarNombreCola(item.id, e.target.value)}
                      placeholder="Nombre del diseño"
                      className="w-full rounded-lg border border-ink-200 px-2 py-1 text-xs text-ink-800 focus:border-flame-500 focus:outline-none"
                    />
                    <span className="truncate text-[10px] text-ink-400" title={item.file.name}>
                      {item.file.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Resumen detallado de subida */}
          {resumen && (
            <div className="space-y-2 border-t border-ink-100 pt-3">
              {resumen.exitosas > 0 && (
                <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {resumen.exitosas} diseño(s) subido(s) correctamente.
                </div>
              )}

              {resumen.fallidas.length > 0 && (
                <div className="space-y-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
                  <div className="flex items-center gap-2 font-semibold">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    No se pudieron subir {resumen.fallidas.length} imagen(es) (quedaron en la cola):
                  </div>
                  <ul className="list-inside list-disc space-y-0.5">
                    {resumen.fallidas.map((f, i) => (
                      <li key={i}>
                        <span className="font-semibold">{f.archivoOriginal}</span> — {f.motivo}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 3. CATÁLOGO ACTUAL PROTAGONISTA */}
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
                onChange={setFiltroCategoria}
                placeholder="Categoría"
                searchPlaceholder="Filtrar..."
              />
            </div>
            <div className="w-1/2 sm:w-48">
              <SearchableSelect
                options={opcionesTemp}
                value={filtroTemporada}
                onChange={setFiltroTemporada}
                placeholder="Temporada"
                searchPlaceholder="Filtrar..."
              />
            </div>
          </div>
        </div>

        {cargandoLista ? (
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
                    onClick={() => abrirEdicion(d)}
                    className="rounded-lg bg-white/95 p-1.5 text-ink-600 shadow hover:text-ink-900"
                    title="Editar"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEliminar(d)}
                    className="rounded-lg bg-white/95 p-1.5 text-red-500 shadow hover:bg-red-50"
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

      {/* 4. MODAL DE EDICIÓN */}
      {editando && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink-900">Editar diseño</h3>
              <button
                type="button"
                onClick={() => setEditando(null)}
                className="rounded-lg p-1 text-ink-400 hover:bg-ink-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-700">Nombre</label>
                <input
                  type="text"
                  value={editNombre}
                  onChange={(e) => setEditNombre(e.target.value)}
                  className="w-full rounded-xl border border-ink-200 px-3 py-2 text-sm text-ink-900 focus:border-flame-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-ink-700">Categoría</label>
                <SearchableSelect
                  options={opcionesCat}
                  value={editCategoriaId}
                  onChange={setEditCategoriaId}
                  clearable={false}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-ink-700">Temporada</label>
                <SearchableSelect
                  options={opcionesTemp}
                  value={editTemporadaId}
                  onChange={setEditTemporadaId}
                  placeholder="General (sin temporada)"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-ink-700">
                  Reemplazar imagen (opcional)
                </label>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => setEditImagen(e.target.files?.[0] ?? null)}
                  className="w-full text-xs text-ink-600 file:mr-3 file:rounded-lg file:border-0 file:bg-ink-100 file:px-3 file:py-1.5 file:font-semibold file:text-ink-700 hover:file:bg-ink-200"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" size="sm" onClick={() => setEditando(null)}>
                Cancelar
              </Button>
              <Button
                variant="primary"
                size="sm"
                loading={guardandoEdicion}
                onClick={handleGuardarEdicion}
              >
                Guardar cambios
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}