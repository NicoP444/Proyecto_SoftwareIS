import { useEffect, useState } from 'react';
import Modal from '../Modal';
import { clp, formatearFecha } from './formato';
import { obtenerUsuario } from '../../services/http.js';
import { listarRentabilidadMes, verMovimientos } from '../../services/rentabilidad.service.js';

// rentabilidad del mes: totales del mes y una tarjeta por cada evento, con su detalle de movimientos
// (solo lo ven el Dueño y el Contador)
// declaramos el componente funcional...
export default function RentabilidadMes() {
  //Obtenemos el rol del usuario...
  const rol = String(obtenerUsuario()?.rol ?? '').toUpperCase();
  const permitido = rol === 'DUENO' || rol === 'CONTADOR';

  // estados (hooks)
  const [mes, setMes] = useState(new Date().toLocaleDateString('sv-SE').slice(0, 7)); // mes elegido, formato AAAA-MM (parte en el mes actual)
  const [datos, setDatos] = useState(null); // totales y eventos del mes que entrega el servidor
  const [error, setError] = useState('');
  const [detalle, setDetalle] = useState(null); // evento abierto en la ventana: { evento, movimientos } (null = cerrada)
  const [errorDetalle, setErrorDetalle] = useState('');

  // pide al servidor la rentabilidad cada vez que el usuario cambia el mes
  useEffect(() => {
    if (!permitido || !mes) return; // sin permiso o sin mes elegido, no se pide nada
    const [anio, numero] = mes.split('-'); // '2026-11' → anio = '2026', numero = '11'
    listarRentabilidadMes(anio, Number(numero))
      .then((d) => {
        setDatos(d);
        setError('');
      })
      .catch((e) => setError(e.message));
  }, [mes, permitido]);

  // abre la ventana de un evento y pide sus movimientos al servidor
  async function abrir(evento) {
    setDetalle({ evento, movimientos: null }); // abre la ventana de inmediato, todavía sin movimientos
    setErrorDetalle('');
    try {
      const d = await verMovimientos(evento.id_evento);
      setDetalle({ evento, movimientos: d.movimientos }); // cuando llegan, se muestran
    } catch (e) {
      setErrorDetalle(e.message);
    }
  }

  // Solo el Dueño y el Contador ven datos financieros: al resto se le muestra solo este aviso
  if (!permitido) {
    return <div className="fin-alerta fin-alerta-info">Solo el Dueño y el Contador ven la rentabilidad.</div>;
  }

  return (
    <>
      {error && <div className="fin-alerta">{error}</div>}

      {/*El buscador del mes*/}
      <section className="fin-filtros">
        <div className="fin-campo fin-filtro">
          <label htmlFor="mes">Mes</label>
          <input
            id="mes"
            type="month"
            name="mes"
            value={mes}
            onChange={(e) => setMes(e.target.value)} // al cambiar el mes, el useEffect vuelve a pedir los datos
          />
        </div>
      </section>



      {/*Resultados del mes */}
      {datos && (
        <section className="fin-panel">


          {/*Con ganancia y con perdida */}
          <div className="fin-panel-cab">
            <strong className="fin-panel-titulo">Eventos del mes</strong>
            <span className="fin-contador">
              {datos.totales.ganancias} con ganancia · {datos.totales.perdidas} con pérdida
            </span>
          </div>



          {/* Totales del mes */}
          <div className="fin-resultado" style={{ marginTop: 0, marginBottom: 16 }}>
            <div className="fin-linea">
              <span>Ingresos del mes</span>
              <span>{clp(datos.totales.ingresos)}</span>
            </div>
            <div className="fin-linea">
              <span>Costos del mes</span>
              <span>− {clp(datos.totales.costos)}</span>
            </div>
            <div className="fin-linea fin-linea-total">
              <span>Resultado del mes</span>
              <span>{clp(datos.totales.resultado)}</span>
            </div>
          </div>



          {/* Lista de eventos del mes (si no hay, se muestra un mensaje) */}
          {datos.eventos.length === 0 ? (
            <p className="fin-vacio">No hay eventos realizados en este mes</p>
          ) 
          
          : (
            <div className="fin-grid">



              {/* una tarjeta por evento; los eventos vienen del servidor, por eso se usa .map */}
              {datos.eventos.map((e) => (
                <article key={e.id_evento} className="fin-card">
                  {/* Cabecera de la tarjeta: tipo de evento, fecha, cliente y resultado */}
                  <div className="fin-card-cab">
                    <div className="fin-card-titulo">
                      <strong>{e.tipo_evento}</strong>
                      <span className="fin-sub">
                        {formatearFecha(e.fecha)} · {e.cliente}
                      </span>
                    </div>
                    <span className="fin-monto">{clp(e.resultado)}</span>
                  </div>



                  {/* Detalle: ingresos y costos del evento */}
                  <div className="fin-detalle">
                    <span>Ingresos: {clp(e.ingresos)}</span>
                    <span>Costos: {clp(e.costos)}</span>
                  </div>



                  {/* Pie: chip de ganancia/pérdida y botón ver detalle */}
                  <div className="fin-card-pie">
                    {/* "definitiva" = la jornada del evento ya está cerrada */}
                    <span className={`fin-estado fin-estado-${e.tipo === 'GANANCIA' ? 'ganancia' : 'perdida'}`}>
                      {e.tipo === 'GANANCIA' ? 'Ganancia' : 'Pérdida'}
                      {e.definitiva ? ' · definitiva' : ''}
                    </span>



                    {/* Botón ver detalle: abre la ventana de movimientos */}
                    <button type="button" className="fin-btn fin-btn-chico" onClick={() => abrir(e)}>
                      Ver detalle
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}



      {/* ===== Ventana: movimientos del evento elegido ===== */}
      <Modal
        abierto={Boolean(detalle)}
        onCerrar={() => setDetalle(null)}
        titulo={detalle ? `Movimientos · ${detalle.evento.tipo_evento} ${formatearFecha(detalle.evento.fecha)}` : ''}
        ancho="amplio"
      >
        {errorDetalle && <div className="fin-alerta">{errorDetalle}</div>}

        {/* mientras movimientos es null (cargando) no se muestra nada */}
        {detalle?.movimientos && (
          detalle.movimientos.length === 0 ? (
            <p className="fin-vacio">Este evento no tiene movimientos</p>
          ) : (
            <div className="fin-resultado" style={{ marginTop: 0 }}>
              {/* una línea por movimiento: fecha · concepto — detalle, y el monto con + (ingreso) o − (costo) */}
              {detalle.movimientos.map((m, i) => (
                <div key={i} className="fin-linea">
                  <span>
                    {formatearFecha(m.fecha)} · {m.concepto} — {m.detalle}
                  </span>
                  <span>
                    {m.tipo === 'INGRESO' ? '+' : '−'} {clp(m.monto)}
                  </span>
                </div>
              ))}
            </div>
          )
        )}
      </Modal>
    </>
  );
}