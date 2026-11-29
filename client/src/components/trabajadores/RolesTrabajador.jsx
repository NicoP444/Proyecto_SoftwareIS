import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { asignarRol, quitarRol } from '../../services/personalServicio.js';
import { rolesDe } from './ayudas.js';

// Devuelve el porcentaje referencial del rol como texto (ej: "15%").
// Prisma puede mandar los Decimal como string ("15.50"), por eso se pasa a Number.
function textoPorcentaje(rol) {
  if (rol.porcentaje_referencial == null) return '';
  return `${Number(rol.porcentaje_referencial)}%`;
}

export default function RolesTrabajador({ trabajador, roles, onCambio }) {
  // estados (hooks)
  const [rolElegido, setRolElegido] = useState(''); // rol elegido en el select
  const [error, setError] = useState(''); // mensaje de error, si lo hay
  const [trabajando, setTrabajando] = useState(false); // true mientras se asigna o se quita
  const [rolAQuitar, setRolAQuitar] = useState(null); // rol pendiente de confirmar (abre la ventana)

  const asignados = rolesDe(trabajador); // roles que ya tiene el trabajador
  const idsAsignados = asignados.map((r) => r.id_rol);
  // roles que aún no tiene (solo activos, porque el backend rechaza los inactivos)
  // se pasa a mayúscula porque el back puede mandar el estado en minúscula ('activo')
  const sinAsignar = roles.filter(
    (r) => !idsAsignados.includes(r.id_rol) && String(r.estado ?? 'ACTIVO').toUpperCase() === 'ACTIVO'
  );
  // el back manda el estado del trabajador en minúscula ('activo'), por eso se pasa a mayúscula
  const trabajadorActivo = String(trabajador.estado ?? '').toUpperCase() === 'ACTIVO';

  // rol seleccionado en el select, para mostrar su porcentaje antes de asignarlo
  const rolSeleccionado = sinAsignar.find((r) => r.id_rol === Number(rolElegido));

  // cerrar la ventana de confirmación con la tecla Escape
  useEffect(() => {
    if (!rolAQuitar) return;
    function alPresionar(e) {
      if (e.key === 'Escape' && !trabajando) setRolAQuitar(null);
    }
    document.addEventListener('keydown', alPresionar);
    return () => document.removeEventListener('keydown', alPresionar);
  }, [rolAQuitar, trabajando]);

  // se ejecuta cada vez que el usuario cambia el select
  function cambiar(e) {
    setRolElegido(e.target.value);
    setError('');
  }

  // asignar el rol elegido
  async function asignar(e) {
    e.preventDefault(); // evita que el formulario recargue la página
    if (!rolElegido) return;
    setError('');
    setTrabajando(true);
    try {
      await asignarRol(trabajador.id_trabajador, Number(rolElegido));
      setRolElegido(''); // limpia el select
      onCambio(); // avisa a la página para que recargue
    } catch (err) {
      setError(err.message);
    } finally {
      setTrabajando(false);
    }
  }

  // clic en la × : solo abre la ventana de confirmación
  function quitar(rol) {
    setError('');
    setRolAQuitar(rol);
  }

  // cerrar la ventana sin hacer nada
  function cancelarQuitar() {
    if (!trabajando) setRolAQuitar(null);
  }

  // clic en "Quitar" dentro de la ventana: ahora sí se quita el rol
  async function confirmarQuitar() {
    if (!rolAQuitar) return;
    setTrabajando(true);
    try {
      await quitarRol(trabajador.id_trabajador, rolAQuitar.id_rol);
      setRolAQuitar(null); // cierra la ventana
      onCambio();
    } catch (err) {
      setError(err.message);
      setRolAQuitar(null); // cierra la ventana para que se vea el error
    } finally {
      setTrabajando(false);
    }
  }

  return (
    <div className="formulario">
      {error && <div className="mensaje mensaje-error">{error}</div>}

      {/* Lista de roles que ya tiene el trabajador (salida) */}
      <h4 className="subtitulo">Roles asignados</h4>
      <div className="lista-roles">
        {asignados.length === 0 && <span className="texto-tenue">Aún no tiene roles.</span>}
        {asignados.map((rol) => (
          <span key={rol.id_rol} className="chip-rol">
            {rol.nombre}
            {textoPorcentaje(rol) && (
              <span className="chip-porcentaje"> · {textoPorcentaje(rol)}</span>
            )}

            {/*boton eliminar*/}
            <button
              type="button"
              className="chip-quitar"
              onClick={() => quitar(rol)}
              disabled={trabajando}
              aria-label={`Quitar rol ${rol.nombre}`}
              title="Quitar rol"
            >
              ×
            </button>
          </span>
        ))}
      </div>

      {/* Formulario para asignar un rol nuevo (entrada) */}
      {!trabajadorActivo ? (
        <p className="texto-tenue">El trabajador está inactivo: no se le pueden asignar roles.</p>
      ) : (
        <form className="fila-asignar" onSubmit={asignar}>
          <div className="campo">
            <label htmlFor="rol-asignar">Asignar otro rol</label>
            <select
              id="rol-asignar"
              name="rol"
              value={rolElegido}
              onChange={cambiar}
              disabled={sinAsignar.length === 0 || trabajando}
            >
              <option value="">
                {sinAsignar.length === 0 ? 'No quedan roles por asignar' : 'Selecciona un rol'}
              </option>
              {sinAsignar.map((rol) => (
                <option key={rol.id_rol} value={rol.id_rol}>
                  {rol.nombre}
                  {textoPorcentaje(rol) && ` (${textoPorcentaje(rol)})`}
                </option>
              ))}
            </select>
            {rolSeleccionado && textoPorcentaje(rolSeleccionado) && (
              <small className="texto-tenue">
                Porcentaje referencial: {textoPorcentaje(rolSeleccionado)}
              </small>
            )}
          </div>

          <button
            type="submit"
            className="boton boton-principal"
            disabled={!rolElegido || trabajando}
          >
            {trabajando ? 'Guardando…' : 'Asignar'}
          </button>
        </form>
      )}

      {/* Ventana de confirmación para quitar un rol */}
      {rolAQuitar && createPortal(
        <div
          className="modal-fondo modal-fondo-confirmar"
          onClick={(e) => e.target === e.currentTarget && cancelarQuitar()} // clic fuera = cancelar
        >
          <div
            className="modal modal-confirmar"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirmar-titulo"
          >
            <h3 id="confirmar-titulo" className="confirmar-titulo">Quitar rol</h3>
            <p className="confirmar-mensaje">
              ¿Quitar el rol <strong>{rolAQuitar.nombre}</strong> a{' '}
              <strong>{trabajador.nombre}</strong>?
            </p>

            <div className="acciones">

              {/*Boton cancelar*/}
              <button type="button" className="boton" onClick={cancelarQuitar} disabled={trabajando}>
                Cancelar
              </button>

              {/*Boton aceptar...*/}
              <button
                type="button"
                className="boton boton-principal boton-peligro"
                onClick={confirmarQuitar}
                disabled={trabajando}
                autoFocus // accion rapida, puede apretar enter o espacio
              >
                {trabajando ? 'Quitando…' : 'Quitar'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}