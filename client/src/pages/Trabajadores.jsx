import { useEffect, useState } from 'react';
import { Plus, Search, Tags, Users, UserCheck, UserMinus, UserX } from 'lucide-react';
import Modal from '../components/Modal';
import HistorialTrabajador from '../components/historialTrabajador';
import TarjetaTrabajador from '../components/trabajadores/TarjetaTrabajador';
import FichaTrabajador from '../components/trabajadores/FichaTrabajador';
import FormularioTrabajador from '../components/trabajadores/FormularioTrabajador';
import FormularioRol from '../components/trabajadores/FormularioRol';
import { ESTADOS, nombreCompleto, rolesDe } from '../components/trabajadores/ayudas.js';
import { actualizarRol, crearRol, crearTrabajador, listarRoles, listarTrabajadores } from '../services/personalServicio.js';
import '../styles/Trabajadores.css';

export default function Trabajadores() {
  // Datos que vienen del back
  const [trabajadores, setTrabajadores] = useState([]);
  const [roles, setRoles] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  // Filtros (lo que ingresa el usuario)
  const [busqueda, setBusqueda] = useState('');
  const [filtroRol, setFiltroRol] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');

  // Ventanas abiertas
  const [idAbierto, setIdAbierto] = useState(null); // ficha del trabajador
  const [creandoTrabajador, setCreandoTrabajador] = useState(false);
  const [rolEditando, setRolEditando] = useState(undefined); // undefined = cerrado, null = abre en "crear", objeto = abre modificando ese rol

  // Cambia cada vez que se guarda algo, para que las tarjetas se actualicen
  const [version, setVersion] = useState(0);

  // pide al servidor los trabajadores y los roles al mismo tiempo
  async function cargarDatos() {
    try {
      setError('');
      const [listaTrabajadores, listaRoles] = await Promise.all([listarTrabajadores(), listarRoles()]);
      setTrabajadores(listaTrabajadores);
      setRoles(listaRoles);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  // se cargan los datos una sola vez, al entrar a la página
  useEffect(() => {
    cargarDatos();
  }, []);

  // se ejecuta cuando la ficha guarda algo
  function alCambiar() {
    cargarDatos();
    setVersion(version + 1);
  }

  async function guardarTrabajadorNuevo(datos) {
    const nuevo = await crearTrabajador(datos);
    setCreandoTrabajador(false);
    await cargarDatos();
    setIdAbierto(nuevo.id_trabajador); // se abre su ficha para asignarle roles y disponibilidad
  }

  // El formulario de rol decide si crea o modifica: `rol` viene con el rol elegido, o null si es nuevo
  async function guardarRol(datos, rol) {
    if (rol) {
      await actualizarRol(rol.id_rol, datos);
    } else {
      await crearRol(datos);
    }
    await cargarDatos(); // refresca la lista de roles y las tarjetas; la ventana queda abierta
  }

  // Aplicar filtros
  const texto = busqueda.trim().toLowerCase();
  const filtrados = trabajadores.filter((t) => {
    const coincideTexto = nombreCompleto(t).toLowerCase().includes(texto);
    const coincideRol = !filtroRol || rolesDe(t).some((r) => r.id_rol === Number(filtroRol));
    const coincideEstado = !filtroEstado || t.estado === filtroEstado;
    return coincideTexto && coincideRol && coincideEstado;
  });

  const trabajadorAbierto = trabajadores.find((t) => t.id_trabajador === idAbierto);

  // cuenta los trabajadores de un estado ('' = todos)
  function contar(estado) {
    return estado ? trabajadores.filter((t) => t.estado === estado).length : trabajadores.length;
  }

  return (
    <div>
      {/* ===== Título y botones ===== */}
      <div className="encabezado">
        <div>
          <h1>Personal</h1>
          <p>Roles, comisión y disponibilidad del equipo</p>
        </div>
        <div className="encabezado-botones">

          
          {/* Botón gestionar rol */}
          <button type="button" className="boton boton-secundario" onClick={() => setRolEditando(null)}>
            <Tags size={18} /> Gestionar rol
          </button>

          {/* Botón añadir trabajador */}
          <button type="button" className="boton boton-principal" onClick={() => setCreandoTrabajador(true)}>
            <Plus size={18} /> Añadir trabajador
          </button>
        </div>
      </div>

      {/* ===== Resumen por estado (también sirve de filtro) ===== */}
      <div className="indicadores">
        {/* Cuadro 1: total personal */}
        <button
          type="button"
          className={`indicador azul clickeable ${filtroEstado === '' ? 'seleccionado' : ''}`}
          onClick={() => setFiltroEstado('')}
        >
          <span className="indicador-titulo">
            <Users size={16} /> Total personal
          </span>
          <strong className="indicador-valor">{contar('')}</strong>
        </button>

        {/* Cuadro 2: activos */}
        <button
          type="button"
          className={`indicador verde clickeable ${filtroEstado === 'activo' ? 'seleccionado' : ''}`}
          onClick={() => setFiltroEstado('activo')}
        >
          <span className="indicador-titulo">
            <UserCheck size={16} /> Activos
          </span>
          <strong className="indicador-valor">{contar('activo')}</strong>
        </button>

        {/* Cuadro 3: con licencia */}
        <button
          type="button"
          className={`indicador naranjo clickeable ${filtroEstado === 'licencia' ? 'seleccionado' : ''}`}
          onClick={() => setFiltroEstado('licencia')}
        >
          <span className="indicador-titulo">
            <UserMinus size={16} /> Con licencia
          </span>
          <strong className="indicador-valor">{contar('licencia')}</strong>
        </button>

        {/* Cuadro 4: inactivos */}
        <button
          type="button"
          className={`indicador rojo clickeable ${filtroEstado === 'inactivo' ? 'seleccionado' : ''}`}
          onClick={() => setFiltroEstado('inactivo')}
        >
          <span className="indicador-titulo">
            <UserX size={16} /> Inactivos
          </span>
          <strong className="indicador-valor">{contar('inactivo')}</strong>
        </button>
      </div>

      {/* ===== Filtros (inputs del usuario) ===== */}
      <div className="filtros">
        {/* Input de búsqueda por nombre */}
        <div className="buscador">
          <Search size={18} />
          <input
            className="input"
            type="search"
            name="busqueda"
            placeholder="Buscar por nombre"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            aria-label="Buscar trabajador"
          />
        </div>

        {/* Select de rol */}
        <div className="campo">
          <label htmlFor="filtro-rol">Filtrar por rol</label>
          <select
            id="filtro-rol"
            name="filtroRol"
            value={filtroRol}
            onChange={(e) => setFiltroRol(e.target.value)}
          >
            <option value="">Todos los roles</option>
            {roles.map((rol) => (
              <option key={rol.id_rol} value={rol.id_rol}>
                {rol.nombre}
              </option>
            ))}
          </select>
        </div>

        {/* Select de estado */}
        <div className="campo">
          <label htmlFor="filtro-estado">Filtrar por estado</label>
          <select
            id="filtro-estado"
            name="filtroEstado"
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
          >
            <option value="">Todos los estados</option>
            {ESTADOS.map((estado) => (
              <option key={estado.valor} value={estado.valor}>
                {estado.texto}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ===== Lista de trabajadores ===== */}
      <section className="panel">
        <div className="panel-cabecera">
          <h2>Personal</h2>
          <span>
            {filtrados.length} de {trabajadores.length}
          </span>
        </div>

        {error && <div className="mensaje mensaje-error">{error}</div>}
        {cargando && <p className="vacio">Cargando trabajadores…</p>}
        {!cargando && filtrados.length === 0 && <p className="vacio">No hay trabajadores que coincidan.</p>}

        <div className="grilla">
          {filtrados.map((t) => (
            <TarjetaTrabajador
              key={t.id_trabajador}
              trabajador={t}
              version={version}
              onAbrir={() => setIdAbierto(t.id_trabajador)}
            />
          ))}
        </div>
      </section>

      {/* ===== Ventanas ===== */}

      {/* Ventana: ficha del trabajador */}
      <Modal abierto={Boolean(trabajadorAbierto)} onCerrar={() => setIdAbierto(null)} titulo="Ficha del trabajador" ancho="amplio">
        {trabajadorAbierto && (
          <>
            {/* RF-P7-11: historial de eventos, remuneración y pagos (solo lo ven Dueño y Contador) */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
              <HistorialTrabajador trabajador={trabajadorAbierto} />
            </div>

            <FichaTrabajador
              trabajador={trabajadorAbierto}
              roles={roles}
              onCambio={alCambiar}
              onCrearRol={() => setRolEditando(null)}
              onEditarRol={setRolEditando}
            />
          </>
        )}
      </Modal>

      {/* Ventana: añadir trabajador */}
      <Modal abierto={creandoTrabajador} onCerrar={() => setCreandoTrabajador(false)} titulo="Añadir trabajador">
        <FormularioTrabajador
          textoBoton="Crear trabajador"
          onGuardar={guardarTrabajadorNuevo}
          onCancelar={() => setCreandoTrabajador(false)}
        />
      </Modal>

      {/* Ventana: crear y modificar roles en un solo formulario */}
      <Modal abierto={rolEditando !== undefined} onCerrar={() => setRolEditando(undefined)} titulo="Roles de trabajo">
        <FormularioRol
          roles={roles}
          rolInicial={rolEditando}
          onGuardar={guardarRol}
          onCancelar={() => setRolEditando(undefined)}
        />
      </Modal>
    </div>
  );
}