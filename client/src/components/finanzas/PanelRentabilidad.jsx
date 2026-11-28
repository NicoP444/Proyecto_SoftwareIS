import { useEffect, useState } from 'react';
import { clp } from './formato';
import { verRentabilidad } from '../../services/rentabilidad.service.js';

// panel de la pestaña Rentabilidad: muestra cuánto se ganó o perdió en un evento
// (ingresos − remuneraciones − gastos − pérdidas de inventario = resultado)

export default function PanelRentabilidad({ idEvento }) {
  // estados (hooks)
  const [r, setR] = useState(null); // rentabilidad del evento que entrega el servidor (null = todavía no llega)
  const [error, setError] = useState(''); // mensaje de error, si lo hay

  // pide al servidor la rentabilidad cada vez que se elige otro evento
  useEffect(() => {
    verRentabilidad(idEvento)
      .then((d) => {
        setR(d); // guarda los datos para mostrarlos
        setError(''); // limpia un error anterior, si había
      })
      .catch((e) => setError(e.message));
  }, [idEvento]);

  return (
    <>
      {/* Mensaje de error */}
      {error && <div className="fin-alerta">{error}</div>}

      {/*Rentabilidad del evento*/}
      {r && (
        <section className="fin-panel">


          {/* Cabecera: título y chip de ganancia o pérdida */}
          <div className="fin-panel-cab">
            <strong className="fin-panel-titulo">Rentabilidad del evento</strong>

            {/* el color del chip cambia según sea ganancia o pérdida; "definitiva" = la jornada ya está cerrada */}
            <span className={`fin-estado fin-estado-${r.tipo === 'GANANCIA' ? 'ganancia' : 'perdida'}`}>
              {r.tipo === 'GANANCIA' ? 'Ganancia' : 'Pérdida'}{r.definitiva ? ' · definitiva' : ''}
            </span>
          </div>


          {/* Detalle del cálculo: primero lo que entra (+), luego lo que sale (−), y al final el resultado */}
          <div className="fin-resultado">
            {/* Reemplazamos "Pagos del cliente" por "Precio acordado" */}
            {/* Ingresos */}


            <div className="fin-linea"><span>Precio acordado del evento</span><span>{clp(r.precio_acordado)}</span></div>
            <div className="fin-linea"><span>Aportes de auspiciadores</span><span>{clp(r.aportes_auspiciadores)}</span></div>


            {/* Costos */}
            <div className="fin-linea"><span>Remuneraciones</span><span>− {clp(r.remuneraciones)}</span></div>
            <div className="fin-linea"><span>Gastos del evento</span><span>− {clp(r.gastos)}</span></div>
            <div className="fin-linea"><span>Pérdidas de inventario</span><span>− {clp(r.perdidas_inventario)}</span></div>

            
            {/* Resultado final (ingresos − costos) */}
            <div className="fin-linea fin-linea-total"><span>Resultado</span><span>{clp(r.resultado)}</span></div>
          </div>

          {/* Nota al pie: explica si el resultado ya quedó fijo o todavía puede cambiar */}
          <p className="fin-texto-suave" style={{ marginTop: 16 }}>
            {r.definitiva
              ? 'La jornada está cerrada: este resultado quedó fijo.'
              : 'Se actualiza con cada cambio en los montos y queda fijo al cerrar la jornada.'}
          </p>
        </section>
      )}
    </>
  );
}