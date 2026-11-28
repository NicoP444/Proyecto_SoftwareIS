import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { clp } from './formato';
import { listarRemuneraciones, definirPorcentaje } from '../../services/remuneracion.service.js';


const calcularMonto = (porcentaje, precio) =>
  Math.floor((Math.round(porcentaje * 100) * precio + 5000) / 10000);

const leer = (texto) => {
  const t = String(texto).trim().replace(',', '.'); // quita espacios y cambia la coma por punto
  return t === '' || Number.isNaN(Number(t)) ? null : Number(t);
};

export default function PanelRemuneraciones({ idEvento, idDueno, puedeEditar }) {
  // estados (hooks)
  const [datos, setDatos] = useState(null); // precio, tope y asignaciones que entrega el servidor (null = todavía no llegan)
  const [escrito, setEscrito] = useState({}); // lo que el Dueño cambió, por asignación: { id_asignacion: 'texto escrito' }
  const [error, setError] = useState(''); // mensaje de error, si lo hay
  const [version, setVersion] = useState(0); // sube cada vez que se guarda un porcentaje, para volver a pedir los datos

  // pide al servidor las remuneraciones cada vez que se elige otro evento o se guarda un porcentaje
  useEffect(() => {
    listarRemuneraciones(idEvento) // predeterminadamente los de los roles...
      .then((d) => {
        setDatos(d); // guarda los datos para mostrarlos
        setError(''); // limpia un error anterior, si había
      })
      .catch((e) => setError(e.message));
  }, [idEvento, version]);

  const precio = datos?.precio_acordado ?? 0;
  const editable = puedeEditar && datos?.editable; 
  const tope = datos?.tope_porcentaje ?? 100;

  
  const filas = (datos?.asignaciones ?? []).map((a) => {
    const cambiado = escrito[a.id_asignacion] !== undefined;
    const texto = String(escrito[a.id_asignacion] ?? a.porcentaje ?? a.porcentaje_referencial ?? '');
    const valor = leer(texto); // el texto convertido a número (o null)
    return {
      ...a, 
      texto,
      valor,
      sugerido: !cambiado && a.porcentaje === null && a.porcentaje_referencial !== null, // aún sin guardar
      pendiente: cambiado || (a.porcentaje === null && a.porcentaje_referencial !== null), // hay algo por guardar (activa el botón)
      fueraDeRango: valor !== null && (valor < 0 || valor > tope), // no se puede guardar
    };
  });

  const porcentajeRepartido = Math.round(filas.reduce((s, f) => s + (f.valor ?? 0), 0) * 100) / 100;

  const montoRepartido = filas.reduce((s, f) => s + (f.valor === null ? 0 : calcularMonto(f.valor, precio)), 0);

  async function guardar(f) {
    if (f.fueraDeRango) return;
    try {
      await definirPorcentaje(f.id_asignacion, { id_dueno: idDueno, porcentaje: f.valor });
      // borra lo escrito de ese trabajador: ahora se mostrará el valor guardado que viene del servidor
      setEscrito((e) => {
        const copia = { ...e };
        delete copia[f.id_asignacion];
        return copia;
      });
      setVersion((v) => v + 1); // vuelve a pedir los datos
    } catch (e) {
      setError(e.message); // el back explica, por ejemplo, el tope o el máximo permitido
    }
  }

  return (
    <>
      {/* Mensaje de error */}
      {error && <div className="fin-alerta">{error}</div>}



      {/* Porcentajes del evento  */}
      {datos && (
        <section className="fin-panel">
          {/* Cabecera: precio del evento y cuánto queda para la empresa (monto y %) */}
          <div className="fin-panel-cab">
            <strong className="fin-panel-titulo">Porcentajes del evento · {clp(precio)}</strong>
            <span className="fin-contador">
              Queda para la empresa: {clp(precio - montoRepartido)} ({Math.round((100 - porcentajeRepartido) * 100) / 100}%)
            </span>
          </div>



          {/* Aviso del tope: solo aparece si hay un máximo menor a 100% */}
          {tope < 100 && (
            <p className="fin-texto-suave" style={{ marginBottom: 16 }}>
              Cada trabajador puede recibir como máximo el {tope}% del precio acordado.
            </p>
          )}



          {/* Lista de trabajadores (si no hay, se muestra un mensaje) */}
          {filas.length === 0 ? (
            <p className="fin-vacio">Este evento no tiene trabajadores asignados</p>
          ) : (
            <div className="fin-grid">

              
              {/* una tarjeta por trabajador; vienen del servidor, por eso se usa .map */}
              {filas.map((f) => (
                <article key={f.id_asignacion} className="fin-card">
                  {/* Cabecera de la tarjeta: inicial, nombre, rol y monto que le toca */}
                  <div className="fin-card-cab">
                    <span className="fin-avatar">{f.trabajador.charAt(0).toUpperCase()}</span>
                    <div className="fin-card-titulo">
                      <strong>{f.trabajador}</strong>
                      <span className="fin-sub">{f.rol}</span>
                    </div>
                    {/* si no hay porcentaje se muestra una raya; si hay, el monto calculado */}
                    <span className="fin-monto">{f.valor === null ? '—' : clp(calcularMonto(f.valor, precio))}</span>
                  </div>

                  {/* ===== Input del porcentaje (lo que escribe el Dueño) ===== */}
                  <div className="fin-campo">
                    <label htmlFor={`pct-${f.id_asignacion}`}>Porcentaje del precio (máx. {tope}%)</label>
                    <div className="fin-pct-campo">
                      <input
                        id={`pct-${f.id_asignacion}`} // id único por trabajador, une el label con su input
                        type="text" // texto y no number, para aceptar coma decimal (12,5)
                        inputMode="decimal" // en el celular muestra el teclado numérico
                        disabled={!editable} // bloqueado si no es el Dueño o la jornada está cerrada
                        value={f.texto}
                        // guarda lo escrito solo para este trabajador, sin tocar a los demás
                        onChange={(e) => setEscrito({ ...escrito, [f.id_asignacion]: e.target.value })}
                      />
                      <span>%</span>
                    </div>

                    {/* Mensaje de error: supera el tope o es negativo */}
                    {f.fueraDeRango && (
                      <span className="fin-pct-ayuda fin-pct-error">
                        {f.valor > tope ? `Supera el tope de ${tope}% por trabajador` : 'El porcentaje no puede ser negativo'}
                      </span>
                    )}

                    {/* Ayuda: el valor viene sugerido por el rol y todavía no se guarda */}
                    {!f.fueraDeRango && f.sugerido && (
                      <span className="fin-pct-ayuda">Sugerido por el rol · aún sin guardar</span>
                    )}
                  </div>

                  {/* ===== Botones (solo si se puede editar) ===== */}
                  {editable && (
                    <div className="fin-card-pie">
                      {/* Botón "Sugerido": vuelve al porcentaje del rol, solo si el input tiene otro valor */}
                      {f.porcentaje_referencial !== null && f.texto !== String(f.porcentaje_referencial) ? (
                        <button
                          type="button"
                          className="fin-enlace fin-enlace-boton"
                          onClick={() => setEscrito({ ...escrito, [f.id_asignacion]: String(f.porcentaje_referencial) })}
                        >
                          Sugerido: {f.porcentaje_referencial}%
                        </button>
                      ) : (
                        <span /> // espacio vacío para que el botón Guardar quede a la derecha
                      )}

                      {/* Botón guardar: se activa solo si hay un cambio pendiente y un número válido */}
                      <button
                        type="button"
                        className="fin-btn fin-btn-primario fin-btn-chico"
                        disabled={!f.pendiente || f.valor === null || f.fueraDeRango}
                        onClick={() => guardar(f)}
                      >
                        <Check size={15} /> Guardar
                      </button>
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