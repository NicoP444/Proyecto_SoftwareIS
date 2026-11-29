// Funciones de fechas, horas y direcciones que usan los services de eventos, kits y personal.
// Antes estaban copiadas en cada service; ahora viven aquí y se importan.
import { ValidationError } from "./errores.js";

export const FECHA = /^\d{4}-\d{2}-\d{2}$/; // AAAA-MM-DD
export const HORA = /^([01]\d|2[0-3]):[0-5]\d$/; // HH:MM real, de 00:00 a 23:59

// Prisma entrega fechas y horas como Date: las pasamos a texto para compararlas fácil
export const aHora = (d) => d.toISOString().slice(11, 16); // "09:00"
export const aFecha = (d) => d.toISOString().slice(0, 10); // "2026-11-10"

// Hoy como "AAAA-MM-DD" (sin toISOString, para que no se corra el día por la zona horaria)
export const hoyTexto = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// "09:30" -> 570 (minutos desde la medianoche), para poder restar horas
export const aMinutos = (hhmm) =>
  Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

// Horario de un evento como texto: "09:00–11:00" (se usa en los mensajes de error)
export const franjaDe = (evento) =>
  `${aHora(evento.hora_inicio)}–${aHora(evento.hora_termino)}`;

// true si "AAAA-MM-DD" es una fecha que existe. Rechaza "2026-02-31" (JS la pasaría al 3 de marzo)
// y "2026-13-45" (sin este chequeo, toISOString() lanza un error y el servidor respondía 500)
export const fechaEsReal = (fecha) => {
  if (!FECHA.test(fecha ?? "")) return false;
  const d = new Date(`${fecha}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === fecha;
};

// Dos franjas se traslapan si una empieza antes de que la otra termine (y al revés)
export const seTraslapan = (iniA, finA, iniB, finB) => iniA < finB && finA > iniB;

// ¿La franja "HH:MM"–"HH:MM" se traslapa con el horario de otro evento?
export const seTraslapaCon = (horaInicio, horaTermino, otro) =>
  seTraslapan(
    horaInicio,
    horaTermino,
    aHora(otro.hora_inicio),
    aHora(otro.hora_termino),
  );

// Minutos libres entre la franja "HH:MM"–"HH:MM" y otro evento del mismo día.
// Se usa cuando ya sabemos que no se traslapan: es lo que separa un evento del otro.
export const minutosEntre = (horaInicio, horaTermino, otro) => {
  const iniOtro = aMinutos(aHora(otro.hora_inicio));
  const finOtro = aMinutos(aHora(otro.hora_termino));
  return finOtro <= aMinutos(horaInicio)
    ? aMinutos(horaInicio) - finOtro
    : iniOtro - aMinutos(horaTermino);
};

// Deja la dirección sin tildes, mayúsculas, puntuación ni espacios repetidos
const normalizar = (texto) =>
  texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

// Dos eventos están en el mismo lugar si la dirección normalizada es igual
export const mismaDireccion = (a, b) => normalizar(a) === normalizar(b);

// ¿Algún bloque de disponibilidad del trabajador cubre la fecha del evento?
// La disponibilidad se define solo por rango de fechas (fecha_inicio – fecha_termino), sin horas.
export const cubreFecha = (bloques, fecha) =>
  bloques.some(
    (b) => aFecha(b.fecha_inicio) <= fecha && aFecha(b.fecha_termino) >= fecha,
  );

// ---------- Estado del evento ----------
// Con la jornada cerrada los datos del evento quedan fijos: kits, personal, pagos, gastos y el evento mismo.
// queYaNo: lo que ya no se puede hacer, ej: "ya no se pueden cambiar los kits"
// campo (opcional): el campo que se marca con error en la respuesta
export function exigirEventoAbierto(evento, queYaNo, campo) {
  if (evento.estado === "CERRADO") {
    throw new ValidationError(`La jornada está cerrada: ${queYaNo}`, campo);
  }
}