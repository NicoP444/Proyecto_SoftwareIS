import { useEffect, useState } from 'react';
import { CalendarDays, CalendarRange, Mail, Phone, Tags, UserRound } from 'lucide-react';
import { actualizarTrabajador, listarDisponibilidad } from '../../services/personalServicio.js';
import EditorDisponibilidad from './EditorDisponibilidad';
import RolesTrabajador from './RolesTrabajador';
import FormularioTrabajador from './FormularioTrabajador';
import { bloqueVigente, iniciales, nombreCompleto, rolesDe, textoEstado, textoFechasBloque } from './ayudas.js';

/**
 * Ficha completa del trabajador: todo visible y editable de inmediato.
 * Clic 1: abrir la ficha · Clic 2: guardar.
 */
export default function FichaTrabajador({ trabajador, roles, onCambio, onCrearRol, onEditarRol }) {
  // estados (hooks)
  const [disponibilidad, setDisponibilidad] = useState([]); // bloques de fechas del trabajador

  // datos calculados a partir del trabajador
  const nombre = nombreCompleto(trabajador);
  const rolesAsignados = rolesDe(trabajador);
  const comisionMaxima = Math.max(0, ...rolesAsignados.map((r) => Number(r.porcentaje_referencial ?? 0)));
  const vigente = bloqueVigente(disponibilidad); // bloque vigente o el próximo

  // pide al servidor la disponibilidad del trabajador
  function cargarDisponibilidad() {
    listarDisponibilidad(trabajador.id_trabajador)
      .then(setDisponibilidad)
      .catch(() => setDisponibilidad([]));
  }

  // se pide la disponibilidad cada vez que se abre la ficha de otro trabajador
  useEffect(cargarDisponibilidad, [trabajador.id_trabajador]); // eslint-disable-line react-hooks/exhaustive-deps

  // guarda los datos personales que vienen de FormularioTrabajador
  async function guardarDatos(datos) {
    await actualizarTrabajador(trabajador.id_trabajador, datos);
    onCambio(); // avisa a la página para que recargue
  }

  return (
    <div className="ficha">
      {/* ===== Encabezado con los datos principales ===== */}
      <div className={`ficha-encabezado ${trabajador.estado}`}>
        <span className="avatar avatar-grande">{iniciales(nombre)}</span>

        <div className="ficha-identidad">
          {/* Nombre y estado */}
          <div className="tarjeta-nombre">
            <h3>{nombre}</h3>
            <span className={`chip-estado ${trabajador.estado}`}>{textoEstado(trabajador.estado)}</span>
          </div>

          {/* Roles asignados */}
          <div className="lista-roles">
            {rolesAsignados.length === 0 && <span className="texto-tenue">Sin rol asignado</span>}
            {rolesAsignados.map((rol) => (
              <span key={rol.id_rol} className="chip-rol">
                {rol.nombre}
              </span>
            ))}
          </div>

          {/* Contacto */}
          <div className="ficha-contacto">
            <span><Phone size={16} /> {trabajador.telefono_whatsapp || 'Sin teléfono'}</span>
            <span><Mail size={16} /> {trabajador.correo || 'Sin correo'}</span>
          </div>
        </div>

        {/* Disponibilidad vigente */}
        <div className="ficha-semana">
          <span className="etiqueta">Disponibilidad vigente</span>
          {vigente ? (
            <strong>{textoFechasBloque(vigente)}</strong>
          ) : (
            <span className="texto-tenue">Sin disponibilidad</span>
          )}
        </div>
      </div>

      {/* ===== Indicadores rápidos ===== */}
      <div className="indicadores">
        {/* Indicador 1: roles asignados */}
        <div className="indicador azul">
          <span className="indicador-titulo">
            <Tags size={16} /> Roles asignados
          </span>
          <strong className="indicador-valor">{rolesAsignados.length}</strong>
          <span className="indicador-detalle">
            {comisionMaxima ? `Comisión hasta ${comisionMaxima}%` : 'Sin comisión'}
          </span>
        </div>

        {/* Indicador 2: cantidad de bloques */}
        <div className="indicador verde">
          <span className="indicador-titulo">
            <CalendarDays size={16} /> Bloques
          </span>
          <strong className="indicador-valor">{disponibilidad.length}</strong>
          <span className="indicador-detalle">Períodos registrados</span>
        </div>

        {/* Indicador 3: período vigente */}
        <div className="indicador morado">
          <span className="indicador-titulo">
            <CalendarRange size={16} /> Período
          </span>
          <strong className="indicador-valor">
            {vigente ? textoFechasBloque(vigente) : 'Sin período'}
          </strong>
          <span className="indicador-detalle">Bloque vigente o próximo</span>
        </div>
      </div>

      {/* ===== Edición: disponibilidad a la izquierda, roles y datos a la derecha ===== */}
      <div className="ficha-columnas">
        {/* Sección: Disponibilidad */}
        <section className="seccion">
          <div className="seccion-cabecera">
            <CalendarDays size={18} />
            <div>
              <h3>Disponibilidad</h3>
              <p>Bloques de fechas en que puede trabajar</p>
            </div>
          </div>
          <EditorDisponibilidad
            idTrabajador={trabajador.id_trabajador}
            disponibilidad={disponibilidad}
            onGuardado={() => {
              cargarDisponibilidad();
              onCambio();
            }}
          />
        </section>

        <div className="ficha-columna">
          {/* Sección: Roles y comisiones */}
          <section className="seccion">
            <div className="seccion-cabecera">
              <Tags size={18} />
              <div>
                <h3>Roles y comisiones</h3>
                <p>Asigna, quita o crea roles</p>
              </div>
            </div>
            <RolesTrabajador
              trabajador={trabajador}
              roles={roles}
              onCambio={onCambio}
              onCrearRol={onCrearRol}
              onEditarRol={onEditarRol}
            />
          </section>

          {/* Sección: Datos personales */}
          <section className="seccion">
            <div className="seccion-cabecera">
              <UserRound size={18} />
              <div>
                <h3>Datos personales</h3>
                <p>Contacto y estado del trabajador</p>
              </div>
            </div>
            <FormularioTrabajador
              key={trabajador.id_trabajador}
              inicial={{
                nombre: trabajador.nombre ?? '',
                telefono_whatsapp: trabajador.telefono_whatsapp ?? '',
                correo: trabajador.correo ?? '',
                observaciones: trabajador.observaciones ?? '',
                estado: trabajador.estado ?? 'activo',
              }}
              textoBoton="Guardar cambios"
              onGuardar={guardarDatos}
            />
          </section>
        </div>
      </div>
    </div>
  );
}