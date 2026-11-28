import { useEffect, useState } from 'react';
import { Check, Clock, Ban, Lock } from 'lucide-react';
import Modal from '../Modal';
import { clp } from './formato';
import { revisarCierre, cerrarJornada } from '../../services/cierre.service.js';

// panel para revisar y cerrar la jornada de un evento (solo el Dueño puede cerrar)

export default function PanelCierre({ idEvento, idDueno, puedeEditar, onCerrado }) {
  // estados (hooks)
  const [datos, setDatos] = useState(null); // revisión del cierre que entrega el servidor
  const [error, setError] = useState('');
  const [confirmando, setConfirmando] = useState(false); // ventana de confirmación abierta o cerrada
  const [version, setVersion] = useState(0); // sube al cerrar para volver a pedir los datos

  // pide al servidor la revisión del cierre cada vez que cambia el evento o se cierra la jornada
  useEffect(() => {
    revisarCierre(idEvento) // cerificamos si esta cerrado o no...
      .then((d) => {
        setDatos(d);
        setError('');
      })
      .catch((e) => setError(e.message));
  }, [idEvento, version]);

  // cierra la jornada (se ejecuta al confirmar en la ventana)
  async function cerrar() {
    try {
      await cerrarJornada(idEvento, { id_dueno: idDueno, confirmar: true });
      setVersion((v) => v + 1); // vuelve a pedir los datos, ahora como "Cerrada"
      onCerrado(); // avisa a FinanzasEventos para que recargue los eventos
    } catch (e) {
      setError(e.message);
    }
    setConfirmando(false);
  }

  const cerrado = datos?.estado_evento === 'CERRADO';
  const r = datos?.resultado; // números del resultado del evento

  // advertencias que pueden venir del servidor (si no viene, queda undefined)
  const avisoRendiciones = datos?.advertencias.find((a) => a.tipo === 'RENDICIONES_PENDIENTES');
  const avisoKits = datos?.advertencias.find((a) => a.tipo === 'KITS_SIN_RETORNO');

  return (
    <>
      {error && <div className="fin-alerta">{error}</div>}

      {datos && (
        <section className="fin-panel">

          {/*Si esta cerrada...*/}
          <div className="fin-panel-cab">
            <strong className="fin-panel-titulo">Cierre de la jornada</strong>
            {cerrado ? (
              <span className="fin-estado fin-estado-rendida">Cerrada</span>
            ) 
            
            
            : (
              puedeEditar && (

                <button
                  type="button"
                  className="fin-btn fin-btn-primario fin-btn-chico"
                  disabled={!datos.puede_cerrar}
                  onClick={() => setConfirmando(true)}
                >
                  <Lock size={15} /> Cerrar jornada
                </button>
              )
            )}
          </div>



          {/* ===== Revisión 1: porcentajes definidos (si falta alguno, bloquea el cierre) ===== */}
          <div className={`fin-check ${datos.sin_porcentaje.length === 0 ? 'fin-check-ok' : 'fin-check-bloqueo'}`}>
            {datos.sin_porcentaje.length === 0 ? <Check size={18} /> : <Ban size={18} />}
            <div>
              <strong>Porcentajes definidos</strong>
              <span>
                {datos.sin_porcentaje.length === 0
                  ? 'Todos los trabajadores tienen porcentaje'
                  : `Faltan: ${datos.sin_porcentaje.join(', ')}`}
              </span>
            </div>
          </div>


          {/* ===== Revisión 2: rendiciones pendientes (solo avisa, no bloquea) ===== */}
          <div className={`fin-check ${avisoRendiciones ? 'fin-check-aviso' : 'fin-check-ok'}`}>
            {avisoRendiciones ? <Clock size={18} /> : <Check size={18} />}
            <div>
              <strong>Rendiciones pendientes</strong>
              <span>{avisoRendiciones ? avisoRendiciones.detalle.join(', ') : 'Sin pendientes'}</span>
            </div>
          </div>


          {/* ===== Revisión 3: kits sin retorno (solo avisa, no bloquea) ===== */}
          <div className={`fin-check ${avisoKits ? 'fin-check-aviso' : 'fin-check-ok'}`}>
            {avisoKits ? <Clock size={18} /> : <Check size={18} />}
            <div>
              <strong>Kits sin retorno</strong>
              <span>{avisoKits ? avisoKits.detalle.join(', ') : 'Sin pendientes'}</span>
            </div>
          </div>


          {/* ===== Resultado del evento ===== */}
          {r && (
            <div className="fin-resultado">
              <div className="fin-linea">
                <span>Ingresos (precio acordado y aportes)</span>
                <span>{clp(r.ingresos)}</span>
              </div>
              <div className="fin-linea">
                <span>Remuneraciones</span>
                <span>− {clp(r.remuneraciones)}</span>
              </div>
              <div className="fin-linea">
                <span>Gastos del evento</span>
                <span>− {clp(r.gastos)}</span>
              </div>
              <div className="fin-linea">
                <span>Pérdidas de inventario</span>
                <span>− {clp(r.perdidas_inventario)}</span>
              </div>
              <div className="fin-linea fin-linea-total">
                <span>Resultado ({r.tipo === 'GANANCIA' ? 'ganancia' : 'pérdida'})</span>
                <span>{clp(r.resultado)}</span>
              </div>
            </div>
          )}
        </section>
      )}


      {/* ===== Ventana de confirmación ===== */}
      <Modal abierto={confirmando} onCerrar={() => setConfirmando(false)} titulo="Cerrar la jornada">
        <div className="fin-form">
          <p className="fin-texto-suave">
            Las remuneraciones y la rentabilidad quedarán fijas. Los porcentajes y las asignaciones ya no podrán
            cambiarse, y los montos solo los corrige el Contador.
          </p>

          {/* Aviso de rendiciones pendientes */}
          {avisoRendiciones && (
            <div className="fin-alerta fin-alerta-info">
              <strong>Rendiciones pendientes:</strong> {avisoRendiciones.detalle.join(', ')}
            </div>
          )}

          {/* Aviso de kits sin retorno */}
          {avisoKits && (
            <div className="fin-alerta fin-alerta-info">
              <strong>Kits sin retorno:</strong> {avisoKits.detalle.join(', ')}
            </div>
          )}

          {/* Botones */}
          <div className="fin-form-pie">
            {/* Botón cancelar */}
            <button type="button" className="fin-btn" onClick={() => setConfirmando(false)}>
              Cancelar
            </button>

            {/* Botón confirmar cierre */}
            <button type="button" className="fin-btn fin-btn-primario" onClick={cerrar}>
              {avisoRendiciones || avisoKits ? 'Cerrar de todos modos' : 'Cerrar jornada'}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}