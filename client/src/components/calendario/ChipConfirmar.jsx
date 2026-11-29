/**
 * Confirmación en la misma fila (como en Clientes), en vez de la ventana del navegador.
 * La usan los bloques "Trabajadores" (PanelPersonal) y "Kits" (PanelKits) para quitar algo del evento.
 *  - pregunta: texto que se muestra, ej: "¿Quitar a Ana?"
 *  - onQuitar: se llama al presionar "Quitar"
 *  - onCancelar: se llama al presionar "Cancelar"
 */
export default function ChipConfirmar({ pregunta, onQuitar, onCancelar }) {
  return (
    <span className="chip-confirmar">
      {pregunta}
      <button type="button" className="boton boton-peligro" onClick={onQuitar}>
        Quitar
      </button>
      <button
        type="button"
        className="boton boton-secundario"
        onClick={onCancelar}
      >
        Cancelar
      </button>
    </span>
  );
}