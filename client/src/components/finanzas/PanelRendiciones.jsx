import { useEffect, useState } from 'react';
import { Check, Ban } from 'lucide-react';
import { listarRendiciones, marcarRendicion } from '../../services/gastoEvento.service.js';

// panel de la pestaña Rendiciones: una tarjeta por cada trabajador del evento,
// con su estado de rendición (solo el Contador puede marcarlas)

// texto que se muestra en el chip según el estado que manda el servidor
const TEXTO = { PENDIENTE: 'Pendiente', RENDIDA: 'Rendida', SIN_GASTOS: 'Sin gastos' };
// clase CSS del chip según el estado (cambia el color)
const CLASE = { PENDIENTE: 'pendiente', RENDIDA: 'rendida', SIN_GASTOS: 'sin-gastos' };

export default function PanelRendiciones({ idEvento, idContador, puedeEditar }) {
  // estados (hooks)
  const [datos, setDatos] = useState(null); // rendiciones y resumen que entrega el servidor (null = todavía no llegan)
  const [error, setError] = useState(''); // mensaje de error, si lo hay
  const [version, setVersion] = useState(0); // sube cada vez que se marca una rendición, para volver a pedir los datos

  // pide al servidor las rendiciones cada vez que se elige otro evento o se marca una rendición
  useEffect(() => {
    listarRendiciones(idEvento)
      .then((d) => {
        setDatos(d); // guarda los datos para mostrarlos
        setError(''); // limpia un error anterior, si había
      })
      .catch((e) => setError(e.message));
  }, [idEvento, version]);

  // cambia el estado de rendición de un trabajador ('RENDIDA' o 'SIN_GASTOS')
  async function marcar(r, estado) {
    try {
      await marcarRendicion(r.id_asignacion, { id_contador: idContador, estado_rendicion: estado });
      setVersion((v) => v + 1); // vuelve a pedir los datos para mostrar el estado nuevo
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <>
      {/* Mensaje de error */}
      {error && <div className="fin-alerta">{error}</div>}

      {/* ===== Rendiciones del evento (se muestran cuando llegan los datos) ===== */}
      {datos && (
        <section className="fin-panel">
          {/* Cabecera: título y cuántas rendiciones faltan */}
          <div className="fin-panel-cab">
            <strong className="fin-panel-titulo">Rendiciones del evento</strong>
            <span className="fin-contador">Faltan {datos.resumen.pendientes} por rendir</span>
          </div>

          {/* Lista de trabajadores (si no hay, se muestra un mensaje) */}
          {datos.rendiciones.length === 0 ? (
            <p className="fin-vacio">Este evento no tiene trabajadores asignados</p>
          ) : (
            <div className="fin-grid">
              {/* una tarjeta por trabajador; vienen del servidor, por eso se usa .map */}
              {datos.rendiciones.map((r) => (
                <article key={r.id_asignacion} className="fin-card">
                  {/* Cabecera de la tarjeta: inicial, nombre, rol, cantidad de gastos y estado */}
                  <div className="fin-card-cab">
                    <span className="fin-avatar">{r.trabajador.charAt(0).toUpperCase()}</span>
                    <div className="fin-card-titulo">
                      <strong>{r.trabajador}</strong>
                      <span className="fin-sub">{r.rol} · {r.cantidad_gastos} gastos</span>
                    </div>
                    {/* chip de estado: el texto sale de TEXTO y el color de CLASE */}
                    <span className={`fin-estado fin-estado-${CLASE[r.estado_rendicion]}`}>{TEXTO[r.estado_rendicion]}</span>
                  </div>

                  {/* Botones: solo si el usuario es Contador y la rendición sigue pendiente */}
                  {puedeEditar && r.estado_rendicion === 'PENDIENTE' && (
                    <div className="fin-card-pie">
                      {/* si el trabajador tiene gastos → se marca como rendida; si no tiene → sin gastos */}
                      {r.cantidad_gastos > 0 ? (
                        <button type="button" className="fin-btn fin-btn-primario fin-btn-chico" onClick={() => marcar(r, 'RENDIDA')}>
                          <Check size={15} /> Marcar como rendida
                        </button>
                      ) : (
                        <button type="button" className="fin-btn fin-btn-chico" onClick={() => marcar(r, 'SIN_GASTOS')}>
                          <Ban size={15} /> Marcar sin gastos
                        </button>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </>
  );
}