import { useState } from 'react';
import { CalendarRange, Plus, Pencil, Trash2 } from 'lucide-react';
import { 
  crearBloqueDisponibilidad, 
  actualizarBloqueDisponibilidad,
  eliminarBloqueDisponibilidad
} from '../../services/personalServicio.js';
import { periodoMesActual, textoFechasBloque } from './ayudas.js';

//valores fechas predeterminadas...
function  bloqueNuevo() { 
  const mes = periodoMesActual();
  return { fecha_inicio: mes.inicio, fecha_termino: mes.termino }; 
}

//Validacion fechas correctas...
function validar(bloque) {
  if (!bloque.fecha_inicio || !bloque.fecha_termino) return 'Indica la fecha de inicio y de término';
  if (bloque.fecha_inicio > bloque.fecha_termino) return 'La fecha de término debe ser posterior a la de inicio';
  return null;
}

// componente funcional
export default function EditorDisponibilidad({ idTrabajador, disponibilidad, onGuardado }) {
  // declaracion de estado state Hooks
  const [bloque, setBloque] = useState(bloqueNuevo);// tipo date...
  const [mensaje, setMensaje] = useState(null); 
  const [guardando, setGuardando] = useState(false);
  const [bloqueAEliminar, setBloqueAEliminar] = useState(null); 

  //Manejador de eventos genericos...
  function cambiar(e) {
    setBloque({ ...bloque, [e.target.name]: e.target.value }); 
    setMensaje(null);
  }

  //declaramos un componente funciona asincronico...
  async function guardar(e) {
    e.preventDefault(); // preveemos que se actualize el formulario 
    const error = validar(bloque); // validamos el bloque...
    if (error) return setMensaje({ tipo: 'error', texto: error });

    setGuardando(true); 
    try {
      if (bloque.nro_bloque) {
        await actualizarBloqueDisponibilidad(idTrabajador, bloque.nro_bloque, bloque);
        setMensaje({ tipo: 'exito', texto: 'Fechas actualizadas correctamente.' });
      } else {
        await crearBloqueDisponibilidad(idTrabajador, bloque);
        setMensaje({ tipo: 'exito', texto: 'Fechas agregadas correctamente.' });
      }
      setBloque(bloqueNuevo());
      onGuardado();
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message });
    } finally {
      setGuardando(false);
    }
  }

  //declaramos un componente funcional para editar bloque...
  function editarBloque(b) {
    setBloque({ ...b });
    setMensaje(null);
    setBloqueAEliminar(null); // Cancelamos si había un intento de eliminación pendiente
  }

  // Cancela la edición y limpia el form
  function cancelarEdicion() {
    setBloque(bloqueNuevo());
    setMensaje(null);
  }

  // Inicia el proceso de eliminación mostrando la alerta en la UI
  function eliminar(b) {
    setBloqueAEliminar(b);
    setMensaje({ 
      tipo: 'alerta', 
      texto: `¿Confirmas que deseas eliminar la disponibilidad desde el ${textoFechasBloque(b)}?` 
    });
    // Si estábamos editando justo este bloque, limpiamos el formulario para evitar conflictos
    if (bloque.nro_bloque === b.nro_bloque) {
      setBloque(bloqueNuevo());
    }
  }

  // Confirma y ejecuta la eliminación en el backend
  async function confirmarEliminacion() {
    if (!bloqueAEliminar) return;
    
    setGuardando(true);
    try {
      await eliminarBloqueDisponibilidad(idTrabajador, bloqueAEliminar.nro_bloque);
      setMensaje({ tipo: 'exito', texto: 'Disponibilidad eliminada correctamente.' });
      setBloqueAEliminar(null);
      onGuardado();
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message });
      setBloqueAEliminar(null);
    } finally {
      setGuardando(false);
    }
  }

  // Cancela el intento de eliminación
  function cancelarEliminacion() {
    setBloqueAEliminar(null);
    setMensaje(null);
  }

  return (
    <div className="formulario"> 
      <h4 className="subtitulo">Disponibilidad registrada</h4>
      
      {disponibilidad.length === 0 ? ( // si no hay disponibilidades...
        <p className="texto-tenue">Aún no tiene fechas registradas.</p>
      ) : ( 
        <ul className="lista-bloques"> 
          {disponibilidad.map((b) => (
            // listamos las fechas de disponibilidad...
            <li 
              key={b.nro_bloque ? b.nro_bloque : b.fecha_inicio}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}
            >
              {/* Esta parte es para mostrar por pantalla las fechas*/}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                <span className="bloque-fechas">
                  <CalendarRange size={15} /> {textoFechasBloque(b)}
                </span>
              </div>
              
              <div style={{ display: 'flex', gap: '12px' }}>

                {/* boton para actualizar...*/}
                <button 
                  type="button" // tipo boton
                  className="chip-quitar" // su clase 
                  onClick={() => editarBloque(b)}  // la acción 
                  title="Editar fechas" // titulo
                  disabled={guardando || bloqueAEliminar !== null}
                >
                  <Pencil size={15} style={{ color: 'var(--primario)' }} />
                </button>


                {/* boton para eliminar... */}
                <button 
                  type="button" 
                  className="chip-quitar" 
                  onClick={() => eliminar(b)} 
                  title="Eliminar fechas"
                  disabled={guardando || bloqueAEliminar !== null}
                >
                  <Trash2 size={15} style={{ color: 'var(--alerta)' }} />
                </button>


              </div>
            </li>
          ))}
        </ul>
      )}


      <form className="nuevo-bloque" onSubmit={guardar} noValidate>
        <h4 className="subtitulo">{bloque.nro_bloque ? 'Editar fechas' : 'Agregar fechas'}</h4>
        
        {/* Renderizado condicional del mensaje y botones de confirmación */}
        {mensaje && (
          <div className={`mensaje mensaje-${mensaje.tipo}`}>
            <p style={{ margin: 0 }}>{mensaje.texto}</p>
            
            {/* Bloque confimacion de eleiminar */}
            {bloqueAEliminar && (
              <div className="acciones" style={{ display: 'flex', gap: '12px', marginTop: '12px', justifyContent: 'flex-start' }}>
                <button 
                  type="button" 
                  className="boton" 
                  onClick={confirmarEliminacion} 
                  disabled={guardando}
                  style={{ 
                    backgroundColor: 'var(--alerta, #dc2626)', 
                    color: '#ffffff', 
                    borderColor: 'var(--alerta, #dc2626)',
                    padding: '8px 16px', // espacio entre los contenidos
                    borderRadius: '4px',// bordes
                    cursor: 'pointer',
                    fontWeight: 'bold' // grosor de la letra
                  }}
                >

                  {guardando ? 'Eliminando...' : 'Eliminar'}
                </button>

                  {/*boton cancelar eliminación*/}
                <button 
                  type="button" 
                  className="boton" 
                  onClick={cancelarEliminacion} 
                  disabled={guardando}
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        )}

         {/* input de dia inicio*/}
        <div className="fila-doble">
          <div className="campo">
            <label htmlFor="bloque-fecha-inicio">Disponible desde</label>
            <input 
              id="bloque-fecha-inicio" // id
              type="date"  // tipo
              name="fecha_inicio" // nombre
              value={bloque.fecha_inicio}  // evaluado
              onChange={cambiar} // funcion
              disabled={bloqueAEliminar !== null || guardando} 
            />
          </div>

          {/*input dia ultimo*/}
          <div className="campo">
            <label htmlFor="bloque-fecha-termino">Disponible hasta</label>
            <input
              id="bloque-fecha-termino"
              type="date"
              name="fecha_termino"
              min={bloque.fecha_inicio}
              value={bloque.fecha_termino}
              onChange={cambiar}
              disabled={bloqueAEliminar !== null || guardando}
            />
          </div>
        </div>


        <div className="acciones" style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px' }}>
          {bloque.nro_bloque && (
            <button 
              type="button" 
              className="boton" 
              onClick={cancelarEdicion} 
              disabled={guardando || bloqueAEliminar !== null}
            >
              Cancelar
            </button>
          )}
          <button 
            type="submit" 
            className="boton boton-principal" 
            disabled={guardando || bloqueAEliminar !== null}
          >
            {bloque.nro_bloque ? <Pencil size={16} /> : <Plus size={16} />} 
            {guardando ? 'Guardando…' : (bloque.nro_bloque ? 'Actualizar' : 'Agregar')}
          </button>
        </div>
      </form>
    </div>
  );
}