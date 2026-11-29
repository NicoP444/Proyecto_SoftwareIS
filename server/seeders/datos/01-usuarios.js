// ============================================================================
//  1. USUARIOS: exactamente UNO por rol (contraseña de los tres: 123456).
//  Cualquier otra cuenta de Dueño, Contador o Jefe técnico se borra junto
//  con sus sesiones, para que "Administrar usuarios" muestre solo estas tres.
// ============================================================================
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/base.js';

export const USUARIOS = {
  dueno: { nombre: 'Rodrigo Saavedra', correo: 'admin@demo.com' },
  contador: { nombre: 'Camila Contreras', correo: 'contador@sixseven.cl' },
  jefe: { nombre: 'Javier Jara', correo: 'jefe@sixseven.cl' },
};

export default async function sembrarUsuarios(ctx) {
  const hash = await bcrypt.hash('123456', 10);
  const limpio = { contrasena: hash, estado: 'ACTIVO', intentos_fallidos: 0, bloqueado_hasta: null };

  ctx.dueno = await prisma.dueno.upsert({
    where: { correo: USUARIOS.dueno.correo },
    update: { ...limpio, nombre: USUARIOS.dueno.nombre, margen_traslado_min: 60 },
    create: { ...USUARIOS.dueno, ...limpio, margen_traslado_min: 60 },
  });
  ctx.contador = await prisma.contador.upsert({
    where: { correo: USUARIOS.contador.correo },
    update: { ...limpio, nombre: USUARIOS.contador.nombre },
    create: { ...USUARIOS.contador, ...limpio },
  });
  ctx.jefe = await prisma.jefeAreaTecnica.upsert({
    where: { correo: USUARIOS.jefe.correo },
    update: { ...limpio, nombre: USUARIOS.jefe.nombre },
    create: { ...USUARIOS.jefe, ...limpio },
  });

  // Fuera todas las demás cuentas (y sus sesiones): queda solo 1 por rol
  const otrosDuenos = { id_dueno: { not: ctx.dueno.id_dueno } };
  const otrosContadores = { id_contador: { not: ctx.contador.id_contador } };
  const otrosJefes = { id_jefe: { not: ctx.jefe.id_jefe } };
  // (en SQL, "distinto de X" deja fuera los NULL: solo toca sesiones de esas otras cuentas)
  await prisma.sesion.deleteMany({ where: { OR: [otrosDuenos, otrosContadores, otrosJefes] } });
  const borrados = [
    (await prisma.dueno.deleteMany({ where: otrosDuenos })).count,
    (await prisma.contador.deleteMany({ where: otrosContadores })).count,
    (await prisma.jefeAreaTecnica.deleteMany({ where: otrosJefes })).count,
  ].reduce((a, b) => a + b, 0);

  console.log('Usuarios (contraseña 123456), uno por rol:');
  console.log(`  Dueño: ${USUARIOS.dueno.correo} · Contador: ${USUARIOS.contador.correo} · Jefe técnico: ${USUARIOS.jefe.correo}`);
  if (borrados > 0) console.log(`  Se borraron ${borrados} cuenta(s) extra.`);
}
