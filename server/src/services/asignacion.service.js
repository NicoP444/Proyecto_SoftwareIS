import prisma from "../config/prisma.js";
import { ValidationError, NotFoundError } from "../utils/errores.js";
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
import {
  resumirComisiones,
  textoAvisoComision,
} from "../utils/comisionEvento.js";

// Roles del trabajador (con su estado, para mostrar solo los activos)
const INCLUIR_ROLES = {
  select: {
    rol: { select: { id_rol: true, nombre: true, estado: true } },
  },
};
const rolesActivos = (t) =>
  t.roles
    .filter((r) => r.rol.estado === "ACTIVO")
    .map((r) => ({ id_rol: r.rol.id_rol, nombre: r.rol.nombre }));

// Lo que se devuelve de cada asignación (al listar y al asignar)
const DATOS_ASIGNACION = {
  id_asignacion: true,
  id_trabajador: true,
  id_rol: true,
  trabajador: { select: { nombre: true, telefono_whatsapp: true } },
  rol: { select: { nombre: true } },
};

// Busca un evento del dueño o lanza 404
async function obtenerEvento(id_evento, id_dueno) {
  const evento = await prisma.evento.findFirst({
    where: { id_evento, id_dueno },
  });
  if (!evento) throw new NotFoundError("El evento no existe");
  return evento;
}

// Valida fecha y horas que vienen por la URL (RF-P1-03)
const validarFranja = ({ fecha, hora_inicio, hora_termino }) => {
  if (!fechaEsReal(fecha))
    throw new ValidationError("La fecha no es válida", "fecha");
  if (!HORA.test(hora_inicio ?? ""))
    throw new ValidationError("La hora de inicio no es válida", "hora_inicio");
  if (!HORA.test(hora_termino ?? ""))
    throw new ValidationError(
      "La hora de término no es válida",
      "hora_termino",
    );
  if (hora_termino <= hora_inicio) {
    throw new ValidationError(
      "La hora de término debe ser posterior a la de inicio",
      "hora_termino",
    );
  }
};

// ---------- RF-P1-03: personal disponible para una fecha y horario ----------
// Disponible = activo + tiene un bloque de disponibilidad que cubre la franja
// + no está asignado a otro evento que se traslape. Solo lee, no modifica nada.
export const listarPersonalDisponible = async ({
  id_dueno,
  fecha,
  hora_inicio,
  hora_termino,
  id_rol,
  id_evento,
}) => {
  validarFranja({ fecha, hora_inicio, hora_termino });

  // Si estamos asignando a un evento, quienes ya están en él no se vuelven a ofrecer
  const yaEnElEvento = id_evento
    ? (
        await prisma.asignacionPersonal.findMany({
          where: { id_evento },
          select: { id_trabajador: true },
        })
      ).map((a) => a.id_trabajador)
    : [];

  const trabajadores = await prisma.trabajador.findMany({
    where: {
      id_dueno,
      estado: "ACTIVO",
      id_trabajador: { notIn: yaEnElEvento },
      ...(id_rol ? { roles: { some: { id_rol } } } : {}),
    },
    include: {
      roles: INCLUIR_ROLES,
      disponibilidades: true,
      // Solo sus asignaciones de ese día (los eventos son de un solo día)
      asignaciones: {
        where: { evento: { fecha: new Date(`${fecha}T00:00:00Z`) } },
        include: {
          evento: { select: { hora_inicio: true, hora_termino: true } },
        },
      },
    },
    orderBy: { nombre: "asc" },
  });

  return trabajadores
    .filter((t) => {
      const ocupado = t.asignaciones.some((a) =>
        seTraslapaCon(hora_inicio, hora_termino, a.evento),
      );
      return !ocupado && cubreFecha(t.disponibilidades, fecha);
    })
    .map((t) => ({
      id_trabajador: t.id_trabajador,
      nombre: t.nombre,
      telefono_whatsapp: t.telefono_whatsapp,
      rol_fijo: t.rol_fijo,
      roles: rolesActivos(t),
    }));
};

// ---------- Todo el personal, con su estado para una franja opcional ----------
// Sin franja: lista a todos. Con franja (fecha + horas): a cada persona activa
// le agrega si está DISPONIBLE, OCUPADO (en otro evento) o SIN_DISPONIBILIDAD.
export const listarPersonalConEstado = async ({
  id_dueno,
  fecha,
  hora_inicio,
  hora_termino,
}) => {
  const hayFranja = Boolean(fecha || hora_inicio || hora_termino);
  if (hayFranja) validarFranja({ fecha, hora_inicio, hora_termino });

  const trabajadores = await prisma.trabajador.findMany({
    where: { id_dueno },
    include: {
      roles: INCLUIR_ROLES,
      disponibilidades: true,
      ...(hayFranja
        ? {
            asignaciones: {
              where: { evento: { fecha: new Date(`${fecha}T00:00:00Z`) } },
              include: {
                evento: {
                  select: { tipo: true, hora_inicio: true, hora_termino: true },
                },
              },
            },
          }
        : {}),
    },
    orderBy: { nombre: "asc" },
  });

  return trabajadores.map((t) => {
    let estado_franja = null;
    let detalle = null;

    // Solo tiene sentido evaluar la franja de quienes están activos
    if (hayFranja && t.estado === "ACTIVO") {
      const choque = t.asignaciones.find((a) =>
        seTraslapaCon(hora_inicio, hora_termino, a.evento),
      );
      if (choque) {
        estado_franja = "OCUPADO";
        detalle = `En "${choque.evento.tipo}" (${franjaDe(choque.evento)})`;
      } else if (!cubreFecha(t.disponibilidades, fecha)) {
        estado_franja = "SIN_DISPONIBILIDAD";
      } else {
        estado_franja = "DISPONIBLE";
      }
    }

    return {
      id_trabajador: t.id_trabajador,
      nombre: t.nombre,
      telefono_whatsapp: t.telefono_whatsapp,
      rol_fijo: t.rol_fijo,
      estado_cuenta: t.estado, // ACTIVO, LICENCIA o INACTIVO
      estado_franja,
      detalle,
      roles: rolesActivos(t),
    };
  });
};

// ---------- Trabajadores asignados a un evento ----------
export const listarAsignaciones = async (id_evento, id_dueno) => {
  await obtenerEvento(id_evento, id_dueno);

  return prisma.asignacionPersonal.findMany({
    where: { id_evento },
    select: DATOS_ASIGNACION,
    orderBy: { id_asignacion: "asc" },
  });
};

// ---------- Comisiones del evento: total del personal y lo que le queda al dueño ----------
// Solo informa (no bloquea): la decisión final de cuánto repartir es del dueño.
const comisionesDe = async (db, id_evento, precio_acordado) => {
  const asignaciones = await db.asignacionPersonal.findMany({
    where: { id_evento },
    select: {
      porcentaje: true,
      rol: { select: { porcentaje_referencial: true } },
    },
  });
  return resumirComisiones(asignaciones, precio_acordado);
};

export const resumenComisiones = async (id_evento, id_dueno) => {
  const evento = await obtenerEvento(id_evento, id_dueno);
  return comisionesDe(prisma, id_evento, evento.precio_acordado);
};

// ---------- RF-P3-01: asignar un trabajador a un evento con un rol ----------
export const asignarTrabajador = async (
  id_evento,
  { id_trabajador, id_rol, id_dueno },
) => {
  id_trabajador = Number(id_trabajador);
  id_rol = Number(id_rol);
  if (!Number.isInteger(id_trabajador) || id_trabajador <= 0) {
    throw new ValidationError("Debes elegir un trabajador", "id_trabajador");
  }
  if (!Number.isInteger(id_rol) || id_rol <= 0) {
    throw new ValidationError("Debes elegir un rol", "id_rol");
  }

  const evento = await obtenerEvento(id_evento, id_dueno);
  if (evento.estado === "CERRADO") {
    throw new ValidationError(
      "La jornada está cerrada: ya no se puede cambiar la dotación",
      "id_evento",
    );
  }

  const trabajador = await prisma.trabajador.findFirst({
    where: { id_trabajador, id_dueno },
    include: { roles: true, disponibilidades: true },
  });
  if (!trabajador) throw new NotFoundError("El trabajador no existe");
  if (trabajador.estado !== "ACTIVO")
    throw new ValidationError("El trabajador no está activo", "id_trabajador");

  const rol = await prisma.rolTrabajo.findFirst({
    where: { id_rol, id_dueno },
  });
  if (!rol) throw new NotFoundError("El rol no existe");
  if (rol.estado !== "ACTIVO")
    throw new ValidationError("El rol está desactivado", "id_rol");

  // Solo roles que la persona sabe desempeñar
  if (!trabajador.roles.some((r) => r.id_rol === id_rol)) {
    throw new ValidationError(
      `${trabajador.nombre} no sabe desempeñar el rol ${rol.nombre}`,
      "id_rol",
    );
  }

  const yaAsignado = await prisma.asignacionPersonal.findUnique({
    where: { id_evento_id_trabajador: { id_evento, id_trabajador } },
  });
  if (yaAsignado)
    throw new ValidationError(
      `${trabajador.nombre} ya está asignado a este evento`,
      "id_trabajador",
    );

  // No puede estar en otro evento que se traslape
  const horaIni = aHora(evento.hora_inicio);
  const horaFin = aHora(evento.hora_termino);
  const otras = await prisma.asignacionPersonal.findMany({
    where: {
      id_trabajador,
      id_evento: { not: id_evento },
      evento: { fecha: evento.fecha },
    },
    include: { evento: true },
  });
  const choque = otras.find((a) => seTraslapaCon(horaIni, horaFin, a.evento));
  if (choque) {
    throw new ValidationError(
      `${trabajador.nombre} ya está asignado a "${choque.evento.tipo}" (${franjaDe(choque.evento)}) y se traslapa con este evento`,
      "id_trabajador",
    );
  }

  const advertencias = [];

  // Fuera de su disponibilidad (rango de fechas): se permite, pero se avisa
  if (!cubreFecha(trabajador.disponibilidades, aFecha(evento.fecha))) {
    advertencias.push(
      `${trabajador.nombre} queda fuera de su disponibilidad registrada para esa fecha`,
    );
  }

  // Margen de traslado (RF-P3-02): otro evento el mismo día en otra dirección, con poco tiempo entre ambos
  const { margen_traslado_min } = await prisma.dueno.findUnique({
    where: { id_dueno },
    select: { margen_traslado_min: true },
  });
  for (const a of otras) {
    if (mismaDireccion(a.evento.direccion, evento.direccion)) continue;
    // Ya sabemos que no se traslapan: el tiempo libre es lo que separa un evento del otro
    const espera = minutosEntre(horaIni, horaFin, a.evento);
    if (espera < margen_traslado_min) {
      advertencias.push(
        `Entre este evento y "${a.evento.tipo}" hay solo ${espera} min y están en direcciones distintas (el margen de traslado es de ${margen_traslado_min} min)`,
      );
    }
  }

  // La asignación y su registro en el historial van juntos: o se guardan ambos o ninguno
  const asignacion = await prisma.$transaction(async (tx) => {
    const creada = await tx.asignacionPersonal.create({
      data: { id_evento, id_trabajador, id_rol, id_dueno },
      select: DATOS_ASIGNACION,
    });

    // RF-P1-07: el cambio de dotación queda en el historial del evento
    await tx.historialCambio.create({
      data: {
        tabla_afectada: "asignacion_personal",
        dato: `evento #${id_evento}: personal`,
        valor_nuevo: `${creada.trabajador.nombre} (${creada.rol.nombre})`.slice(0, 255),
        motivo: "Trabajador asignado al evento",
        id_dueno,
        id_evento,
      },
    });

    return creada;
  });

  // Comisión total del evento con la nueva persona: si es alta, se avisa (no se bloquea)
  const comisiones = await comisionesDe(
    prisma,
    id_evento,
    evento.precio_acordado,
  );
  const avisoComision = textoAvisoComision(comisiones);
  if (avisoComision) advertencias.push(avisoComision);

  return { asignacion, advertencias, comisiones };
};

// ---------- Quitar a un trabajador del evento (cuando cambia la dotación) ----------
export const quitarAsignacion = async (id_evento, id_asignacion, id_dueno) => {
  const asignacion = await prisma.asignacionPersonal.findFirst({
    where: { id_asignacion, id_evento, id_dueno },
    include: {
      evento: true,
      trabajador: { select: { nombre: true } },
      rol: { select: { nombre: true } },
      _count: {
        select: {
          gastos: true,
          pagos_remuneracion: true,
          salidas_a_cargo: true,
        },
      },
    },
  });
  if (!asignacion) throw new NotFoundError("La asignación no existe");
  if (asignacion.evento.estado === "CERRADO") {
    throw new ValidationError(
      "La jornada está cerrada: ya no se puede cambiar la dotación",
      "id_evento",
    );
  }

  // Si ya tiene movimientos registrados, quitarlo dejaría datos huérfanos
  const bloqueos = [];
  if (asignacion._count.gastos > 0) bloqueos.push("gastos registrados");
  if (asignacion._count.pagos_remuneracion > 0)
    bloqueos.push("pagos de remuneración");
  if (asignacion._count.salidas_a_cargo > 0) bloqueos.push("kits a su cargo");
  if (bloqueos.length > 0) {
    throw new ValidationError(
      `No se puede quitar a ${asignacion.trabajador.nombre}: tiene ${bloqueos.join(", ")}`,
      "id_asignacion",
    );
  }

  // Quitar y registrar en el historial van juntos
  await prisma.$transaction([
    prisma.asignacionPersonal.delete({ where: { id_asignacion } }),
    prisma.historialCambio.create({
      data: {
        tabla_afectada: "asignacion_personal",
        dato: `evento #${id_evento}: personal`,
        valor_anterior: `${asignacion.trabajador.nombre} (${asignacion.rol.nombre})`.slice(0, 255),
        motivo: "Trabajador quitado del evento",
        id_dueno,
        id_evento,
      },
    }),
  ]);
};