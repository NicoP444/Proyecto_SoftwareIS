import prisma from '../config/prisma.js';
import { ValidationError, NotFoundError } from '../utils/errores.js';

// Campos del rol que devolvemos siempre (incluye el porcentaje referencial)
const rolSelect = {
  id_rol: true,
  nombre: true,
  porcentaje_referencial: true,
  estado: true,
};

// Todas las funciones auxiliares reciben `db` (por defecto prisma).
// Dentro de una transacción se les pasa `tx`, así todo queda en la misma transacción.

// Obtiene un trabajador del dueño o lanza 404
const obtenerTrabajador = async (idTrabajador, idDueno, db = prisma) => {
  const trabajador = await db.trabajador.findFirst({
    where: { id_trabajador: idTrabajador, id_dueno: idDueno },
    select: { id_trabajador: true, nombre: true, estado: true },
  });
  if (!trabajador) throw new NotFoundError('Trabajador no encontrado');
  return trabajador;
};

// Igual que arriba, pero para un rol
const obtenerRol = async (idRol, idDueno, db = prisma) => {
  const rol = await db.rolTrabajo.findFirst({
    where: { id_rol: idRol, id_dueno: idDueno },
    select: rolSelect,
  });
  if (!rol) throw new NotFoundError('Rol no encontrado');
  return rol;
};

// Verifica que todos los roles existan, sean del dueño y estén activos
const validarRoles = async (idsRoles, idDueno, db = prisma) => {
  if (idsRoles.length === 0) return;

  const roles = await db.rolTrabajo.findMany({
    where: { id_rol: { in: idsRoles }, id_dueno: idDueno },
    select: { id_rol: true, estado: true },
  });

  // Set: no permite duplicados y permite buscar rápido con .has()
  const encontrados = new Set(roles.map((r) => r.id_rol));
  const faltantes = idsRoles.filter((id) => !encontrados.has(id));
  if (faltantes.length) {
    throw new NotFoundError(`Roles no encontrados: ${faltantes.join(', ')}`);
  }

  const inactivos = roles.filter((r) => r.estado !== 'ACTIVO').map((r) => r.id_rol);
  if (inactivos.length) {
    throw new ValidationError(`Roles inactivos: ${inactivos.join(', ')}`, 'roles');
  }
};

// Un trabajador inactivo no puede recibir roles
const validarTrabajadorActivo = (trabajador) => {
  if (trabajador.estado !== 'ACTIVO') {
    throw new ValidationError('No se pueden asignar roles a un trabajador inactivo', 'id_trabajador');
  }
};

// Roles actuales del trabajador, ordenados por nombre (con porcentaje)
const rolesDeTrabajador = async (idTrabajador, db = prisma) => {
  const filas = await db.desempena.findMany({
    where: { id_trabajador: idTrabajador },
    select: { rol: { select: rolSelect } },
    orderBy: { rol: { nombre: 'asc' } },
  });
  return filas.map((f) => f.rol);
};

// GET /trabajadores/:id/roles
export const listarRolesDeTrabajador = async (idTrabajador, idDueno) => {
  const trabajador = await obtenerTrabajador(idTrabajador, idDueno);
  const roles = await rolesDeTrabajador(idTrabajador);
  return {
    trabajador: { id_trabajador: trabajador.id_trabajador, nombre: trabajador.nombre },
    roles,
  };
};

// PUT /trabajadores/:id/roles — reemplaza la lista completa de roles
export const asignarRoles = (idTrabajador, idsRoles, idDueno) =>
  prisma.$transaction(async (tx) => {
    const trabajador = await obtenerTrabajador(idTrabajador, idDueno, tx);
    // Si se manda [] (quitar todos), se permite aunque el trabajador esté inactivo
    if (idsRoles.length > 0) validarTrabajadorActivo(trabajador);
    await validarRoles(idsRoles, idDueno, tx);

    // 1) Quitar los que ya no están seleccionados
    const { count: quitados } = await tx.desempena.deleteMany({
      where: { id_trabajador: idTrabajador, id_rol: { notIn: idsRoles } },
    });

    // 2) Agregar los nuevos (skipDuplicates ignora los que ya tenía)
    const { count: agregados } = await tx.desempena.createMany({
      data: idsRoles.map((id_rol) => ({ id_trabajador: idTrabajador, id_rol })),
      skipDuplicates: true,
    });

    const roles = await rolesDeTrabajador(idTrabajador, tx);
    return { agregados, quitados, roles };
  });

// POST /trabajadores/:id/rol/:idRol — asigna un rol
export const agregarRol = async (idTrabajador, idRol, idDueno) => {
  const trabajador = await obtenerTrabajador(idTrabajador, idDueno);
  validarTrabajadorActivo(trabajador);
  await validarRoles([idRol], idDueno);

  // Si ya lo tiene, Prisma lanza P2002 y manejarError responde 409
  await prisma.desempena.create({ data: { id_trabajador: idTrabajador, id_rol: idRol } });
  return rolesDeTrabajador(idTrabajador);
};

// DELETE /trabajadores/:id/rol/:idRol — desasigna un rol
export const quitarRol = async (idTrabajador, idRol, idDueno) => {
  await obtenerTrabajador(idTrabajador, idDueno);

  const { count } = await prisma.desempena.deleteMany({
    where: { id_trabajador: idTrabajador, id_rol: idRol },
  });
  if (count === 0) throw new NotFoundError('El trabajador no tiene ese rol');

  return rolesDeTrabajador(idTrabajador);
};

// GET /rol/:idRol/trabajadores — trabajadores activos que tienen el rol
export const listarTrabajadoresDeRol = async (idRol, idDueno) => {
  const rol = await obtenerRol(idRol, idDueno);

  const filas = await prisma.desempena.findMany({
    where: { id_rol: idRol, trabajador: { estado: 'ACTIVO', id_dueno: idDueno } },
    select: {
      trabajador: {
        select: { id_trabajador: true, nombre: true, telefono_whatsapp: true, rol_fijo: true },
      },
    },
    orderBy: { trabajador: { nombre: 'asc' } },
  });

  return { rol, trabajadores: filas.map((f) => f.trabajador) };
};
