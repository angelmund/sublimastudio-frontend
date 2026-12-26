import { useState, useEffect, FormEvent } from 'react';
import { UploadCloud, X } from 'lucide-react';
import Button from '@/components/ui/Button';
import FormModal from '@/components/ui/FormModal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import SearchableSelect from '@/components/ui/SearchableSelect';
import PanelSubidaDisenos from '@/components/disenos/PanelSubidaDisenos';
import CatalogoDisenosGrid from '@/components/disenos/CatalogoDisenosGrid';
import api from '@/lib/api/client';
import {
  Diseno,
  getDisenos,
  actualizarDiseno,
  eliminarDiseno,
} from '@/lib/api/disenos';
import { useToast } from '@/context/ToastContext';
import { getApiErrorMessage } from '@/lib/api/errorHandler';

interface Opcion {
  id: number;
  nombre: string;
}

export default function SubirDisenos() {
  const { showToast } = useToast();

  const [mostrarSubida, setMostrarSubida] = useState(false);

  // Catálogos
  const [categorias, setCategorias] = useState<Opcion[]>([]);
  const [temporadas, setTemporadas] = useState<Opcion[]>([]);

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

  // Modal de confirmación para eliminar
  const [disenoEliminar, setDisenoEliminar] = useState<Diseno | null>(null);
  const [eliminando, setEliminando] = useState(false);

  const cargarDisenos = async () => {
    setCargandoLista(true);
    try {
      const data = await getDisenos({
        categoria_id: filtroCategoria || undefined,
        temporada_id: filtroTemporada || undefined,
      });
      setDisenos(data);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Error al cargar los diseños.'), 'error');
    } finally {
      setCargandoLista(false);
    }
  };

  useEffect(() => {
    const cargarOpciones = async () => {
      try {
        const [resCat, resTemp] = await Promise.all([
          api.get('/api/v1/categorias'),
          api.get('/api/v1/temporadas'),
        ]);
        setCategorias(Array.isArray(resCat.data) ? resCat.data : resCat.data.data ?? []);
        setTemporadas(Array.isArray(resTemp.data) ? resTemp.data : resTemp.data.data ?? []);
      } catch (err) {
        showToast(getApiErrorMessage(err, 'Error al cargar categorías y temporadas.'), 'error');
      }
    };
    cargarOpciones();
  }, []);

  useEffect(() => {
    cargarDisenos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtroCategoria, filtroTemporada]);

  const abrirEdicion = (d: Diseno) => {
    setEditando(d);
    setEditNombre(d.nombre);
    setEditCategoriaId(String(d.categoria_id));
    setEditTemporadaId(d.temporada_id ? String(d.temporada_id) : '');
    setEditImagen(null);
  };

  const handleGuardarEdicion = async (e: FormEvent) => {
    e.preventDefault();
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
      showToast('Diseño actualizado correctamente.', 'success');
      await cargarDisenos();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Error al actualizar el diseño.'), 'error');
    } finally {
      setGuardandoEdicion(false);
    }
  };

  const confirmarEliminar = async () => {
    if (!disenoEliminar) return;
    setEliminando(true);
    try {
      await eliminarDiseno(disenoEliminar.id);
      setDisenos((prev) => prev.filter((item) => item.id !== disenoEliminar.id));
      setDisenoEliminar(null);
      showToast('Diseño eliminado correctamente.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Error al eliminar el diseño.'), 'error');
    } finally {
      setEliminando(false);
    }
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

      {/* 2. PANEL DE SUBIDA COLAPSABLE */}
      {mostrarSubida && (
        <PanelSubidaDisenos
          opcionesCat={opcionesCat}
          opcionesTemp={opcionesTemp}
          onSubidaExitosa={cargarDisenos}
        />
      )}

      {/* 3. CATÁLOGO ACTUAL */}
      <CatalogoDisenosGrid
        disenos={disenos}
        cargando={cargandoLista}
        opcionesCat={opcionesCat}
        opcionesTemp={opcionesTemp}
        filtroCategoria={filtroCategoria}
        filtroTemporada={filtroTemporada}
        onChangeCategoria={setFiltroCategoria}
        onChangeTemporada={setFiltroTemporada}
        onEditar={abrirEdicion}
        onEliminar={setDisenoEliminar}
      />

      {/* 4. MODAL DE EDICIÓN (reutilizando FormModal) */}
      <FormModal
        open={!!editando}
        onClose={() => setEditando(null)}
        title="Editar diseño"
        onSubmit={handleGuardarEdicion}
        submitting={guardandoEdicion}
        submitLabel="Guardar cambios"
        maxWidth="md"
      >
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
      </FormModal>

      {/* 5. CONFIRMACIÓN DE ELIMINACIÓN (reutilizando ConfirmDialog) */}
      <ConfirmDialog
        open={!!disenoEliminar}
        title="Eliminar diseño"
        message={`¿Seguro que quieres eliminar "${disenoEliminar?.nombre}"?`}
        confirmLabel="Sí, eliminar"
        loading={eliminando}
        onConfirm={confirmarEliminar}
        onCancel={() => setDisenoEliminar(null)}
      />
    </div>
  );
}