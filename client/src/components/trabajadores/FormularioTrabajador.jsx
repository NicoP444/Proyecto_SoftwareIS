import { useState } from 'react';
import { ESTADOS } from './ayudas.js';

// lo que vamos a recibir del usuario
const VACIO = { nombre: '', telefono_whatsapp: '', correo: '', observaciones: '', estado: 'activo' };

function validar(datos) { // validamos que todo este bien...
  const errores = {};
  if (!datos.nombre.trim()) errores.nombre = 'Ingresa el nombre';
  if (!datos.telefono_whatsapp.trim()) errores.telefono_whatsapp = 'Ingresa el teléfono de WhatsApp';
  if (datos.correo && !/^\S+@\S+\.\S+$/.test(datos.correo)) errores.correo = 'Correo no válido';
  return errores;
}

/**
 * Formulario de trabajador. Sirve para CREAR y para EDITAR.
 */
export default function FormularioTrabajador({ inicial = VACIO, textoBoton, onGuardar, onCancelar }) {
  // estados (hooks)
  const [datos, setDatos] = useState(inicial);
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState(null);
  const [guardando, setGuardando] = useState(false);

  // se ejecuta cada vez que el usuario escribe en un input o cambia el select
  function cambiar(e) {
    setDatos({ ...datos, [e.target.name]: e.target.value });
    setErrores({ ...errores, [e.target.name]: undefined });
    setMensaje(null);
  }

  async function enviar(e) {
    e.preventDefault(); // evita que el formulario recargue la página
    const encontrados = validar(datos); // validamos los datos del formulario
    setErrores(encontrados); // si hay errores, se muestran bajo cada input
    if (Object.keys(encontrados).length > 0) return; // si hay al menos un error, no se guarda

    setGuardando(true);
    try {
      await onGuardar(datos);
      setMensaje({ tipo: 'exito', texto: 'Datos guardados correctamente.' });
    } catch (error) {
      setMensaje({ tipo: 'error', texto: error.message });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form className="formulario" onSubmit={enviar} noValidate>
      {mensaje && <div className={`mensaje mensaje-${mensaje.tipo}`}>{mensaje.texto}</div>}

      {/* Nombre */}
      <div className="campo">
        <label htmlFor="trabajador-nombre">Nombre</label>
        <input
          id="trabajador-nombre"
          type="text"
          name="nombre"
          value={datos.nombre}
          onChange={cambiar}
          disabled={guardando}
        />
        {errores.nombre && <span className="campo-error">{errores.nombre}</span>}
      </div>

      {/* Estado */}
      <div className="campo">
        <label htmlFor="trabajador-estado">Estado</label>
        <select
          id="trabajador-estado"
          name="estado"
          value={datos.estado}
          onChange={cambiar}
          disabled={guardando}
        >
          {ESTADOS.map((estado) => (
            <option key={estado.valor} value={estado.valor}>
              {estado.texto}
            </option>
          ))}
        </select>
      </div>

      {/* Teléfono y correo */}
      <div className="fila-doble">
        <div className="campo">
          <label htmlFor="trabajador-telefono_whatsapp">Teléfono WhatsApp</label>
          <input
            id="trabajador-telefono_whatsapp"
            type="tel"
            name="telefono_whatsapp"
            placeholder="+56 9 1234 5678"
            value={datos.telefono_whatsapp}
            onChange={cambiar}
            disabled={guardando}
          />
          {errores.telefono_whatsapp && <span className="campo-error">{errores.telefono_whatsapp}</span>}
        </div>

        <div className="campo">
          <label htmlFor="trabajador-correo">Correo electrónico (opcional)</label>
          <input
            id="trabajador-correo"
            type="email"
            name="correo"
            placeholder="nombre@correo.com"
            value={datos.correo}
            onChange={cambiar}
            disabled={guardando}
          />
          {errores.correo && <span className="campo-error">{errores.correo}</span>}
        </div>
      </div>

      {/* Observaciones */}
      <div className="campo">
        <label htmlFor="trabajador-observaciones">Observaciones</label>
        <input
          id="trabajador-observaciones"
          type="text"
          name="observaciones"
          placeholder="Opcional"
          value={datos.observaciones}
          onChange={cambiar}
          disabled={guardando}
        />
      </div>

      {/* Botones */}
      <div className="acciones">
        {/* Botón cancelar (solo aparece si el padre pasa onCancelar) */}
        {onCancelar && (
          <button
            type="button"
            className="boton boton-secundario"
            onClick={onCancelar}
            disabled={guardando}
          >
            Cancelar
          </button>
        )}

        {/* Botón aceptar */}
        <button type="submit" className="boton boton-principal" disabled={guardando}>
          {guardando ? 'Guardando…' : textoBoton}
        </button>
      </div>
    </form>
  );
}