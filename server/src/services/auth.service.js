import prisma from '../config/prisma.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/jwt.js';

const MENSAJE_ERROR_LOGIN = 'No se pudo iniciar sesión. Verifica tus datos o intenta más tarde';

// Buscar correo en las 3 tablas de perfil
async function buscarUsuario(correo) {
  const correoNormalizado = correo.trim().toLowerCase();

  const dueno = await prisma.dueno.findUnique({ where: { correo: correoNormalizado } });
  if (dueno) return { usuario: dueno, rol: 'DUENO', tabla: 'dueno', campoId: 'id_dueno' };

  const contador = await prisma.contador.findUnique({ where: { correo: correoNormalizado } });
  if (contador) return { usuario: contador, rol: 'CONTADOR', tabla: 'contador', campoId: 'id_contador' };

  const jefeArea = await prisma.jefeAreaTecnica.findUnique({ where: { correo: correoNormalizado } });
  if (jefeArea) return { usuario: jefeArea, rol: 'JEFE_TECNICO', tabla: 'jefeAreaTecnica', campoId: 'id_jefe' };

  return null;
}

//Iniciar sesión
export async function iniciarSesion(correo, contrasena) {

  const cuenta = await buscarUsuario(correo);

  if (!cuenta) {
    throw new Error(MENSAJE_ERROR_LOGIN);
  }

  const { usuario, rol, tabla, campoId } = cuenta;

  if (usuario.estado && usuario.estado !== 'ACTIVO') {
    throw new Error(MENSAJE_ERROR_LOGIN);
  }

  if (usuario.bloqueado_hasta && new Date() < new Date(usuario.bloqueado_hasta)) {
    throw new Error('Cuenta bloqueada temporalmente por múltiples intentos fallidos. Intenta nuevamente en 15 minutos.');
  }

  const contrasenaValida = await bcrypt.compare(contrasena, usuario.contrasena);

  
  if (!contrasenaValida) {
    const nuevosIntentos = (usuario.intentos_fallidos || 0) + 1;
    const datosActualizar = { intentos_fallidos: nuevosIntentos };

    // Bloquea 15 minutos al llegar a 5 intentos fallidos
    if (nuevosIntentos >= 5) {
      datosActualizar.bloqueado_hasta = new Date(Date.now() + 15 * 60 * 1000);
      datosActualizar.intentos_fallidos = 0;

      await prisma[tabla].update({
        where: { [campoId]: usuario[campoId] },
        data: datosActualizar,
      });

      throw new Error('Has superado el máximo de intentos fallidos. Tu cuenta quedó bloqueada por 15 minutos.');
    }

    await prisma[tabla].update({
      where: { [campoId]: usuario[campoId] },
      data: datosActualizar,
    });

    throw new Error(MENSAJE_ERROR_LOGIN);
  }

  await prisma[tabla].update({
    where: { [campoId]: usuario[campoId] },
    data: {
      intentos_fallidos: 0,
      bloqueado_hasta: null,
    },
  });

  const ahora = new Date();
  const sesion = await prisma.sesion.create({
    data: {
      fecha_hora_inicio: ahora,
      ultima_actividad: ahora,
      [campoId]: usuario[campoId],
    },
  });

  const payloadToken = {
    id: usuario[campoId],
    [campoId]: usuario[campoId],
    id_sesion: sesion.id_sesion,
    correo: usuario.correo,
    rol,
  };

  const token = jwt.sign(payloadToken, JWT_SECRET, { expiresIn: '8h' });

  return {
    mensaje: 'Inicio de sesión exitoso',
    token,
    id_sesion: sesion.id_sesion,
    usuario: {
      id: usuario[campoId],
      [campoId]: usuario[campoId],
      nombre: usuario.nombre,
      correo: usuario.correo,
      rol,
    },
  };
}

// Cerrar sesión
export async function cerrarSesion(idSesion) {
  if (!idSesion) {
    return { mensaje: 'Sesión cerrada' };
  }

  const sesionExistente = await prisma.sesion.findUnique({
    where: { id_sesion: Number(idSesion) },
  });

  if (sesionExistente && !sesionExistente.fecha_hora_cierre) {
    await prisma.sesion.update({
      where: { id_sesion: Number(idSesion) },
      data: { fecha_hora_cierre: new Date() },
    });
  }

  return { mensaje: 'Sesión cerrada correctamente' };
}