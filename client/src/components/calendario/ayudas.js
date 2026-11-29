/**
 * Funciones pequeñas que usan varios componentes del Calendario (fechas, horas, plata y búsqueda).
 * Antes estaban copiadas en cada componente; ahora viven aquí y se importan
 * (igual que components/trabajadores/ayudas.js para Personal).
 */

// Date -> "2026-11-05" (sin toISOString, para que no se corra el día por zona horaria)
export function clave(fecha) {
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

// Hoy como "AAAA-MM-DD"
export const hoyLocal = () => clave(new Date());

// "2026-11-05" -> Date de ese día (a las 00:00 hora local)
export function desdeClave(texto) {
  const [a, m, d] = texto.split("-").map(Number);
  return new Date(a, m - 1, d);
}

// El back manda "2026-11-05T00:00:00.000Z": nos quedamos con los 10 primeros caracteres
export const claveDe = (evento) => String(evento.fecha).slice(0, 10);

// El back manda "1970-01-01T09:00:00.000Z": nos quedamos con "09:00"
export const horaDe = (valor) => (valor ? String(valor).slice(11, 16) : "");

// "2026-11-05" o "2026-11-05T00:00:00.000Z" -> "05/11/2026"
export const fechaCorta = (f) =>
  String(f).slice(0, 10).split("-").reverse().join("/");

// 250000 -> "$250.000"
export const plata = (n) => "$" + Number(n).toLocaleString("es-CL");

// Para comparar sin importar tildes ni mayúsculas ("matias" encuentra a "Matías")
export const normalizar = (texto) =>
  texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

// "09:30" -> 570 (minutos desde medianoche)
export const minutos = (hora) => {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
};

// 570 -> "09:30"
const aHora = (total) =>
  `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;

const DURACION_SUGERIDA = 120; // al elegir la hora de inicio, el término se sugiere 2 h después
const ULTIMO_MINUTO = 23 * 60 + 55; // los eventos terminan el mismo día

// Hora de término sugerida: 2 h después del inicio, sin pasar de 23:55 ("09:30" -> "11:30")
export const sugerirTermino = (horaInicio) =>
  aHora(Math.min(minutos(horaInicio) + DURACION_SUGERIDA, ULTIMO_MINUTO));