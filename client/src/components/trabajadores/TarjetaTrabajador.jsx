import { useEffect, useState } from 'react';
import { CalendarRange } from 'lucide-react';
import { listarDisponibilidad } from '../../services/personalServicio.js';
import { iniciales, nombreCompleto, rolesDe, textoEstado, textoPeriodo } from './ayudas.js';

/**
 * Tarjeta de un trabajador en la lista. Al hacer clic abre su ficha.
 * "version" cambia cuando algo se guarda, para volver a pedir la disponibilidad.
 */
//decalramos un componente funcional 
export default function TarjetaTrabajador({ trabajador, version, onAbrir }) {
  // delaramos estados hooks
  const [disponibilidad, setDisponibilidad] = useState([]); 
  const nombre = nombreCompleto(trabajador);
  const roles = rolesDe(trabajador);

  useEffect(() => {
    listarDisponibilidad(trabajador.id_trabajador) // llamamos a la funcion listarDisponibilidad, que nos devuelve una promesa con la disponibilidad del trabajador
      .then(setDisponibilidad)
      .catch(() => setDisponibilidad([])); // si hay un error, establecemos la disponibilidad como un array vacío
  }, [trabajador.id_trabajador, version]);

  return (
    // boton
    <button type="button" className={`tarjeta estado-${trabajador.estado}`} onClick={onAbrir}>
      
      {/*cabecera*/}
      <div className="tarjeta-cabecera">
        
        {/*Iniciales nombre*/}
        <span className="avatar">{iniciales(nombre)}</span>
        <div className="tarjeta-identidad">
          
          {/*nombre y estado*/}
          <div className="tarjeta-nombre">
            <strong>{nombre}</strong>
            <span className={`chip-estado ${trabajador.estado}`}>{textoEstado(trabajador.estado)}</span>
          </div>
          
          {/*Mostramos los roles*/}
          <div className="lista-roles">
            {roles.length > 0 ? (
              roles.map((rol) => (
                <span key={rol.id_rol} className="chip-rol">
                  {rol.nombre}
                </span>
              ))
            ) : (
              <span className="texto-tenue">Sin rol asignado</span>
            )}
          </div>
        </div>
      </div>
      
      {/*Bloque disponibilidad*/}
      <div className="tarjeta-disponibilidad">
        <div className="tarjeta-periodo">
          <span className="etiqueta">Disponibilidad</span>
          <span className="texto-tenue">
            {disponibilidad.length} {disponibilidad.length === 1 ? 'bloque' : 'bloques'}
          </span>
        </div>
        <span className="chip-periodo">
          <CalendarRange size={13} />
          {textoPeriodo(disponibilidad)}
        </span>
      </div>
    </button>
  );
}