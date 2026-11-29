// ============================================================================
//  4. ESTE MES Y LA SEMANA (desde hace 8 días hasta la próxima semana)
//
//  Pensado para correrlo y probar HOY, MAÑANA y PASADO MAÑANA:
//   - Hoy, mañana y pasado mañana hay un evento CONFIRMADO con personal y un kit
//     DISPONIBLE reservado → el Jefe técnico registra la SALIDA ese mismo día
//     (el sistema solo deja registrar la salida el día del evento) y, cuando el
//     evento termina, el RETORNO.
//   - Ayer: un evento listo para "Marcar como realizado" y otro con el kit
//     todavía en terreno (retorno pendiente).
//   - Hace 3 días: un kit que no ha vuelto hace más de 24 horas (alerta).
//   - Días con eventos vacíos y días sin eventos, para agregar cosas en vivo.
//  CASO A y CASO B son los dos flujos para hacer en vivo (ver seeders/README.md).
// ============================================================================
import { prisma, dia, mes } from '../lib/base.js';
import { crearEventosPrueba } from '../lib/eventos.js';

const nota = (texto) => `Caso de prueba: ${texto}`;

export default async function sembrarSemana(ctx) {
  const ev = await crearEventosPrueba(
    [
      // ========================== Pasado de este mes ==========================
      {
        tipo: 'Gala aniversario municipal', cliente: 'muni', fecha: dia(-8), ini: '19:00', fin: '23:00',
        dir: 'Salón de Honor Municipalidad, Penco', precio: 450000, estado: 'CERRADO',
        pagos: [['PAGO_TOTAL', 450000, dia(-15)]],
        // Bruno sigue POR PAGAR: el Contador lo puede pagar en vivo
        personal: [['ana', 'cam', 20, 'RENDIDA', 'PAGADA'], ['bruno', 'son', 15, 'SIN_GASTOS', 'POR_PAGAR']],
        gastos: [{ quien: 'ana', tipo_gasto: 'MOVILIZACION', monto: 12000, descripcion: 'Uber ida y vuelta al salón', origen: 'Concepción', destino: 'Penco' }],
        salidas: [{
          kit: 'k6', responsable: 'bruno', sale: '17:00', vuelve: '23:40',
          revision: { 'MIC-006': { estado: 'DANADO', valor: 60000, obs: 'Cápsula golpeada: suena con ruido. Reparación estimada $60.000' } },
        }],
        acuerdos: [{ ausp: 'radio', glosa: 'Canje: difusión radial de la gala', tipo_aporte: 'CANJE', monto: 80000, canje: '10 frases radiales de 30 segundos', menciones: 3, fecha: dia(-9), estado: 'CUMPLIDO', recibidos: [[80000, dia(-9)]] }],
      },
      {
        tipo: 'Seminario de emprendimiento', cliente: 'cultura', fecha: dia(-6), ini: '09:00', fin: '13:00',
        dir: 'Centro Cultural, Penco', precio: 300000, estado: 'REALIZADO',
        nota: nota('jornada por cerrar. Contador: registrar el SALDO de $150.000 y la rendición de Valentina. Dueño: definir el % de Valentina (sin % no deja cerrar) y CERRAR LA JORNADA.'),
        pagos: [['ADELANTO', 150000, dia(-12)]],
        personal: [['sebastian', 'cam', 20, 'SIN_GASTOS'], ['valentina', 'asis', null, 'PENDIENTE']],
      },

      // ========================== Hace 3 días: kit sin retorno ==========================
      {
        tipo: 'Seminario empresarial', cliente: 'muni', fecha: dia(-3), ini: '09:00', fin: '13:00',
        dir: 'Auditorio Municipal, Penco', precio: 320000, estado: 'CONFIRMADO',
        nota: nota('el Kit Terreno 07 salió hace 3 días y no ha vuelto (alerta de más de 24 horas). Jefe: registrar el RETORNO; después el Dueño puede marcarlo como realizado.'),
        pagos: [['PAGO_TOTAL', 320000, dia(-7)]],
        personal: [['carlos', 'cam'], ['sebastian', 'son']],
        salidas: [{ kit: 'k7', responsable: 'carlos', sale: '08:00' }],
        acuerdos: [{ ausp: 'rapidas', glosa: 'Mención al inicio y al cierre del seminario', tipo_aporte: 'DINERO', monto: 120000, menciones: 2, fecha: dia(-5), estado: 'VENCIDO' }],
      },

      // ========================== Ayer ==========================
      {
        tipo: 'Partido liga amateur', cliente: 'andes', fecha: dia(-1), ini: '10:00', fin: '12:30',
        dir: 'Cancha Los Andes, Concepción', precio: 200000, estado: 'CONFIRMADO',
        nota: nota('terminó ayer y el kit ya volvió. Dueño: MARCAR COMO REALIZADO. El acuerdo de Jugos Tío Pepe está VENCIDO con un pago parcial: se puede declarar incobrable.'),
        pagos: [['PAGO_TOTAL', 200000, dia(-4)]],
        personal: [['ana', 'cam'], ['bruno', 'son']],
        salidas: [{ kit: 'k2', responsable: 'ana', sale: '08:30', vuelve: '13:15' }],
        acuerdos: [{ ausp: 'tiopepe', glosa: 'Jugos para el equipo y 2 menciones', tipo_aporte: 'DINERO', monto: 100000, menciones: 2, fecha: dia(-3), estado: 'VENCIDO', recibidos: [[40000, dia(-4)]] }],
      },
      {
        tipo: 'Matrimonio Fuentes-Lagos', cliente: 'sur', fecha: dia(-1), ini: '16:00', fin: '23:00',
        dir: 'Centro de Eventos, Hualpén', precio: 520000, estado: 'CONFIRMADO',
        nota: nota('el Kit Estudio 04 salió ayer y sigue En terreno. Jefe: registrar el RETORNO (se puede marcar un equipo dañado, perdido o robado para ver el incidente).'),
        pagos: [['ADELANTO', 260000, dia(-20)], ['SALDO', 260000, dia(-1)]],
        personal: [['carlos', 'cam'], ['matias', 'swi'], ['valentina', 'asis']],
        salidas: [{ kit: 'k4', responsable: 'matias', sale: '14:00' }],
      },

      // ========================== HOY: CASO A ==========================
      {
        clave: 'casoA',
        tipo: 'CASO A · Transmisión en vivo', cliente: 'liga', fecha: dia(0), ini: '18:00', fin: '21:00',
        dir: 'Gimnasio Universitario, Concepción', precio: 240000, estado: 'CONFIRMADO', gastos_estimados: 25000,
        nota: nota('CASO A, flujo completo de hoy: saldo, salida del Kit Móvil 01, aporte de Gimnasio Fuerza Sur, retorno, marcar realizado, rendición, %, cerrar jornada y pagar remuneraciones.'),
        pagos: [['ADELANTO', 120000, dia(-5)]],
        personal: [['ana', 'cam'], ['bruno', 'son']],
        kits: ['k1'],
        acuerdos: [{ ausp: 'fuerzasur', glosa: 'Logo en pantalla y 3 menciones', tipo_aporte: 'DINERO', monto: 60000, menciones: 3, fecha: dia(1), estado: 'PENDIENTE' }],
        cambios: [{ campo: 'hora_inicio', antes: '17:00', despues: '18:00', motivo: 'La liga atrasó el partido una hora', fecha: dia(-3) }],
      },

      // ========================== MAÑANA ==========================
      {
        tipo: 'Concierto escolar de fin de año', cliente: 'sanmartin', fecha: dia(1), ini: '16:00', fin: '20:00',
        dir: 'Gimnasio Colegio San Martín, Concepción', precio: 280000, estado: 'CONFIRMADO',
        nota: nota('Jefe: registrar la SALIDA del Kit Multicámara 02 este día (antes de las 20:00) y el RETORNO después de las 20:00.'),
        pagos: [['PAGO_TOTAL', 280000, dia(-2)]],
        personal: [['carlos', 'cam'], ['sebastian', 'son'], ['valentina', 'asis']],
        kits: ['k2'],
        cambios: [{ campo: 'hora_inicio', antes: '17:00', despues: '16:00', motivo: 'El colegio adelantó el inicio del concierto', fecha: dia(-2) }],
      },

      // ========================== PASADO MAÑANA ==========================
      {
        tipo: 'Charla de seguridad minera', cliente: 'cultura', fecha: dia(2), ini: '15:00', fin: '19:00',
        dir: 'Teatro Municipal, Penco', precio: 220000, estado: 'CONFIRMADO',
        nota: nota('Jefe: registrar la SALIDA del Kit Alta Gama 03 este día y el RETORNO después de las 19:00. Asignar a Daniela avisa que no tiene disponibilidad.'),
        pagos: [['ADELANTO', 110000, dia(-1)]],
        personal: [['matias', 'swi'], ['ana', 'cam']],
        kits: ['k3'],
      },

      // ========================== En 3 días: CASO B ==========================
      {
        clave: 'casoB',
        tipo: 'CASO B · Aniversario Club Los Andes', cliente: 'andes', fecha: dia(3), ini: '16:00', fin: '22:00',
        dir: 'Sede Club Los Andes, Concepción', precio: 300000, estado: 'PENDIENTE_ADELANTO', registro: 3,
        nota: nota('CASO B, desde cero: dura 6 h y no tiene pagos. Asignar personal y kit, registrar un acuerdo con un auspiciador No confiable (avisa) y el ADELANTO del 50% (pasa a Confirmado).'),
      },

      // ========================== Resto de la semana ==========================
      {
        tipo: 'Feria navideña', cliente: 'muni', fecha: dia(4), ini: '11:00', fin: '15:00',
        dir: 'Plaza de Armas, Penco', precio: 350000, estado: 'CONFIRMADO', registro: 6,
        nota: nota('evento vacío (sin personal ni kits) para asignar en vivo.'),
        pagos: [['ADELANTO', 175000, dia(-3)]],
      },
      {
        tipo: 'Final interescolar de futsal', cliente: 'sanmartin', fecha: dia(5), ini: '17:00', fin: '19:00',
        dir: 'Gimnasio Colegio San Martín, Concepción', precio: 180000, estado: 'CONFIRMADO',
        pagos: [['PAGO_TOTAL', 180000, dia(-2)]],
        personal: [['carlos', 'cam']],
        acuerdos: [{ ausp: 'tornillo', glosa: 'Canje: herramientas para premiar al goleador', tipo_aporte: 'CANJE', monto: 50000, canje: 'Set de herramientas para el goleador', menciones: 2, fecha: dia(5), estado: 'PENDIENTE' }],
      },
      {
        tipo: 'Matrimonio Rojas-Muñoz', cliente: 'sur', fecha: dia(6), ini: '16:00', fin: '23:00',
        dir: 'Viña Santa Cruz, Chiguayante', precio: 500000, estado: 'PENDIENTE_ADELANTO',
        nota: nota('el adelanto de $100.000 no alcanza el 50%. El acuerdo de Automotora Penco Motors está PARCIAL: registrar los $120.000 que faltan → Cumplido.'),
        pagos: [['ADELANTO', 100000, dia(-2)]],
        acuerdos: [{ ausp: 'automotora', glosa: 'Auto de los novios en la transmisión y 4 menciones', tipo_aporte: 'DINERO', monto: 200000, menciones: 4, fecha: dia(4), estado: 'PARCIAL', recibidos: [[80000, dia(-3)]] }],
      },
      // dia(7) y dia(8): sin eventos, para crear nuevos
      {
        tipo: 'Cena de gala de la liga', cliente: 'liga', fecha: dia(10), ini: '20:00', fin: '23:30',
        dir: 'Hotel Sonesta, Concepción', precio: 260000, estado: 'CONFIRMADO',
      },
    ],
    ctx,
    'Este mes y la semana',
  );

  // Gastos fijos del mes actual (abierto)
  const m0 = mes(0);
  const mesContable = await prisma.mesContable.create({ data: { anio: m0.anio, mes: m0.mes } });
  for (const g of [
    { descripcion: 'Arriendo de bodega de equipos', monto: 350000 },
    { descripcion: 'Internet y plataforma de streaming', monto: 45000 },
  ]) {
    await prisma.gastoFijo.create({ data: { ...g, id_mes: mesContable.id_mes, id_contador: ctx.contador.id_contador } });
  }

  ctx.casos = ev;
}
