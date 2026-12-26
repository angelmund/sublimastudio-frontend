import { useState, useRef, DragEvent, ChangeEvent } from 'react';
import {
  UploadCloud,
  X,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import SearchableSelect from '@/components/ui/SearchableSelect';
import { crearDiseno } from '@/lib/api/disenos';
import { getApiErrorMessage } from '@/lib/api/errorHandler';

interface OpcionSelect {
  value: number;
  label: string;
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

interface PanelSubidaDisenosProps {
  opcionesCat: OpcionSelect[];
  opcionesTemp: OpcionSelect[];
  onSubidaExitosa: () => Promise<void> | void;
}

const formatearNombreInicial = (filename: string) =>
  filename
    .replace(/\.[^/.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (l) => l.toUpperCase())
    .trim();

export default function PanelSubidaDisenos({
  opcionesCat,
  opcionesTemp,
  onSubidaExitosa,
}: PanelSubidaDisenosProps) {
  const inputRef = useRef<HTMLInputElement>(null);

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

  const vaciarCola = () => {
    cola.forEach((item) => URL.revokeObjectURL(item.preview));
    setCola([]);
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
      } catch (err) {
        const motivo = getApiErrorMessage(err, 'Error al guardar la imagen.');
        fallidas.push({ archivoOriginal: item.file.name, motivo });
        pendientes.push(item);
      }
    }

    setCola(pendientes);
    setProgreso(null);
    setSubiendo(false);
    setResumen({ exitosas, fallidas });

    if (exitosas > 0) {
      await onSubidaExitosa();
    }
  };

  return (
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
              onClick={vaciarCola}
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
  );
}