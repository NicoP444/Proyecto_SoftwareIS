import prisma from "../config/prisma.js";
import { ValidationError } from "../utils/errores.js";
import {
  HORA,
  aHora,
  aFecha,
  fechaEsReal,
  seTraslapaCon,
  minutosEntre,
  mismaDireccion,
  cubreFecha,
  franjaDe,
} from "../utils/agenda.js";

// Validaciones al MODIFICAR un evento (RF-P1-07): agenda, kits y personal.
// Solo leen la base de datos: si algo no se puede, lanzan un Error; si algo solo hay que revisar, lo devuelven como advertencia.

// ---------- Agenda: la fecha y las horas deben existir y tener sentido ----------
export function validarFormatoAgenda({ fecha, hora_inicio, hora_termino }) {
  if (!fechaEsReal(fecha))
    throw new ValidationError("La fecha no es válida (usa AAAA-MM-DD)");

  for (const [nombre, hora] of [
    ["inicio", hora_inicio],
    ["término", hora_termino],
  ]) {
    const ok =
      HORA.test(hora ?? "") &&
      !Number.isNaN(new Date(`2000-01-01T${hora}:00Z`).getTime());
    if (!ok)
      throw new ValidationError(
        `La hora de ${nombre} no es válida (usa HH:MM)`,
      );
  }
  if (hora_termino <= hora_inicio) {
    throw new ValidationError(
      "La hora de término debe ser posterior a la de inicio (los eventos terminan el mismo día)",
    );
  }
}

/**
 * Revisa que el cambio de fecha, horario o dirección no rompa kits ni personal ya comprometidos.
 *  evento = el evento tal como está hoy en la base de datos
 *  nueva  = { fecha: 'AAAA-MM-DD', hora_inicio: 'HH:MM', hora_termino: 'HH:MM', direccion }
 * Devuelve una lista de advertencias (puede estar vacía). Lanza Error si hay un choque que impide guardar.
 */
export async function validarAgendaEvento(evento, nueva, id_dueno) {
  const advertencias = [];

  const cambioHorario =
    nueva.fecha !== aFecha(evento.fecha) ||
    nueva.hora_inicio !== aHora(evento.hora_inicio) ||
    nueva.hora_termino !== aHora(evento.hora_termino);
  const cambioDireccion = !mismaDireccion(nueva.direccion, evento.direccion);

  // Si no cambió ni el horario ni el lugar, la agenda sigue igual: no hay nada que revisar
  if (!cambioHorario && !cambioDireccion) return advertencias;

  const fechaDia = new Date(`${nueva.fecha}T00:00:00Z`);

  // Margen de traslado (RF-P3-02): vale para personas y para kits
  const { margen_traslado_min } = await prisma.dueno.findUnique({
    where: { id_dueno },
    select: { margen_traslado_min: true },
  });

  // ¿Otra reserva o asignación (o.evento) choca con la franja nueva?
  const seTraslapaConNuevo = (o) =>
    seTraslapaCon(nueva.hora_inicio, nueva.hora_termino, o.evento);

  // ---------- Kits reservados (RF-P1-05) ----------
  const reservas = await prisma.reservaKit.findMany({
    where: { id_evento: evento.id_evento },
    include: {
      kit: { select: { nombre: true, estado: true } },
      salida: { select: { fecha_hora_retorno: true } },
    },
  });

  if (cambioHorario) {
    // Un kit que ya salió a terreno y no ha vuelto no puede quedar atado a otro horario
    const enTerreno = reservas.find(
      (r) => r.salida && !r.salida.fecha_hora_retorno,
    );
    if (enTerreno) {
      throw new ValidationError(
        `No se puede cambiar la fecha ni el horario: el kit "${enTerreno.kit.nombre}" ya salió a terreno y aún no vuelve`,
      );
    }
  }

  if (reservas.length > 0) {
    // Otras reservas de esos mismos kits el día del evento
    const otrasReservas = await prisma.reservaKit.findMany({
      where: {
        id_kit: { in: reservas.map((r) => r.id_kit) },
        id_evento: { not: evento.id_evento },
        evento: { fecha: fechaDia },
      },
      include: {
        kit: { select: { nombre: true } },
        evento: {
          select: {
            tipo: true,
            hora_inicio: true,
            hora_termino: true,
            direccion: true,
          },
        },
      },
    });

    // Ningún kit reservado puede estar en otro evento que se traslape con el nuevo horario
    if (cambioHorario) {
      const choqueKit = otrasReservas.find(seTraslapaConNuevo);
      if (choqueKit) {
        throw new ValidationError(
          `El kit "${choqueKit.kit.nombre}" ya está reservado para "${choqueKit.evento.tipo}" (${franjaDe(choqueKit.evento)}) y se traslapa con el nuevo horario`,
        );
      }
    }

    // Solo se asignan kits completos: si alguno quedó incompleto, se avisa
    for (const r of reservas) {
      if (r.kit.estado === "INCOMPLETO") {
        advertencias.push(`El kit "${r.kit.nombre}" figura incompleto`);
      }
    }

    // Margen de traslado de los kits: otro evento ese día en otra dirección con poco tiempo entre ambos
    for (const o of otrasReservas) {
      if (
        seTraslapaConNuevo(o) ||
        mismaDireccion(o.evento.direccion, nueva.direccion)
      )
        continue;
      const espera = minutosEntre(
        nueva.hora_inicio,
        nueva.hora_termino,
        o.evento,
      );
      if (espera < margen_traslado_min) {
        advertencias.push(
          `Kit "${o.kit.nombre}": entre este evento y "${o.evento.tipo}" hay solo ${espera} min y están en direcciones distintas (el margen de traslado es de ${margen_traslado_min} min)`,
        );
      }
    }
  }

  // ---------- Personal asignado (RF-P3-01) ----------
  const asignaciones = await prisma.asignacionPersonal.findMany({
    where: { id_evento: evento.id_evento },
    include: {
      trabajador: {
        select: { nombre: true, estado: true, disponibilidades: true },
      },
    },
  });
  if (asignaciones.length === 0) return advertencias;

  // RF-P3-01: al modificar se repiten las validaciones, así que no puede seguir asignado
  // quien pasó a licencia o quedó inactivo. Un evento ya realizado no se bloquea (la dotación fue real).
  if (evento.estado !== "REALIZADO") {
    const noActivos = asignaciones.filter(
      (a) => a.trabajador.estado !== "ACTIVO",
    );
    if (noActivos.length > 0) {
      const lista = noActivos
        .map(
          (a) =>
            `${a.trabajador.nombre} (${a.trabajador.estado === "LICENCIA" ? "con licencia" : "inactivo"})`,
        )
        .join(", ");
      throw new ValidationError(
        `No se puede guardar: ${lista} sigue asignado al evento. Quítalo en "Personal y kits" antes de modificar`,
      );
    }
  }

  // Los demás eventos de esos trabajadores el día del evento
  const otras = await prisma.asignacionPersonal.findMany({
    where: {
      id_trabajador: { in: asignaciones.map((a) => a.id_trabajador) },
      id_evento: { not: evento.id_evento },
      evento: { fecha: fechaDia },
    },
    include: { evento: true },
  });

  for (const a of asignaciones) {
    const nombre = a.trabajador.nombre;
    const susOtras = otras.filter((o) => o.id_trabajador === a.id_trabajador);

    // No puede quedar en dos eventos al mismo tiempo (esto sí impide guardar)
    const choque = susOtras.find(seTraslapaConNuevo);
    if (choque) {
      throw new ValidationError(
        `${nombre} ya está asignado a "${choque.evento.tipo}" (${franjaDe(choque.evento)}) y se traslapa con el nuevo horario. Quítalo del evento o elige otro horario`,
      );
    }

    // Fuera de su disponibilidad registrada (rango de fechas): se permite, pero se avisa
    if (!cubreFecha(a.trabajador.disponibilidades, nueva.fecha)) {
      advertencias.push(
        `${nombre} queda fuera de su disponibilidad registrada para esa fecha`,
      );
    }

    // Margen de traslado: otro evento ese día en otra dirección con poco tiempo entre ambos
    for (const o of susOtras) {
      if (mismaDireccion(o.evento.direccion, nueva.direccion)) continue;
      const espera = minutosEntre(
        nueva.hora_inicio,
        nueva.hora_termino,
        o.evento,
      );
      if (espera < margen_traslado_min) {
        advertencias.push(
          `${nombre}: entre este evento y "${o.evento.tipo}" hay solo ${espera} min y están en direcciones distintas (el margen de traslado es de ${margen_traslado_min} min)`,
        );
      }
    }
  }

  return advertencias;
}