// ============================================================================
//  4. ESTE MES Y LA SEMANA (desde hace 8 días hasta la próxima semana)
//
//  Pensado para correrlo y probar HOY, MAÑANA y PASADO MAÑANA:
//   - Jornadas REALIZADAS en 3 situaciones para "Cerrar jornada":
//       con bloqueo (falta un %), con advertencia (rendición pendiente) y lista.
//   - Eventos CONFIRMADOS que ya terminaron, para "Marcar como realizado":
//       3 listos y 4 bloqueados por distintos motivos (kit en terreno,
//       kit que nunca salió, sin personal y evento que aún no termina).
//   - HOY 4 eventos y PASADO MAÑANA 5 eventos (el mismo kit se usa 2 veces ese
//     día). El sistema solo deja registrar la SALIDA el día del evento y el
//     RETORNO después de su hora de término.
//   - Un evento que se puede ELIMINAR, eventos vacíos y días sin eventos.
//  CASO A y CASO B son los dos flujos para hacer en vivo (ver seeders/README.md).
// ============================================================================
import { prisma, dia, mes } from '../lib/base.js';
import { crearEventosPrueba } from '../lib/eventos.js';

const nota = (texto) => `Caso de prueba: ${texto}`;

export default async function sembrarSemana(ctx) {
  const ev = await crearEventosPrueba(
    [
      // ============================ CERRADO (hace 8 días) ============================
      {
        tipo: 'Gala aniversario municipal', cliente: 'muni', fecha: dia(-8), ini: '19:00', fin: '23:00',
        dir: 'Salón de Honor Municipalidad, Penco', precio: 450000, estado: 'CERRADO',
        pagos: [['PAGO_TOTAL', 450000, dia(-15)]],
        // Bruno sigue POR PAGAR: el Contador lo puede pagar en vivo
        personal: [['ana', 'cam', 20, 'RENDIDA', 'PAGADA'], ['bruno', 'son', 15, 'SIN_GASTOS', 'POR_PAGAR']],
        gastos: [{ quien: 'ana', tipo_gasto: 'MOVILIZACION', monto: 12000, descripcion: 'Uber ida y vuelta al salón', origen: 'Concepción', destino: 'Penco' }],
        // El kit volvió a bodega a la mañana siguiente y ahí se encontró el micrófono dañado
        salidas: [{
          kit: 'k6', responsable: 'bruno', sale: '17:00', vuelve: '10:00', vuelveDiaSiguiente: true,
          revision: { 'MIC-006': { estado: 'DANADO', valor: 60000, obs: 'Cápsula golpeada: suena con ruido. Reparación estimada $60.000' } },
        }],
        acuerdos: [{ ausp: 'radio', glosa: 'Canje: difusión radial de la gala', tipo_aporte: 'CANJE', monto: 80000, canje: '10 frases radiales de 30 segundos', menciones: 3, fecha: dia(-9), estado: 'CUMPLIDO', recibidos: [[80000, dia(-9)]] }],
      },

      // ============================ REALIZADOS: para CERRAR LA JORNADA ============================
      {
        tipo: 'Seminario de emprendimiento', cliente: 'cultura', fecha: dia(-6), ini: '09:00', fin: '13:00',
        dir: 'Centro Cultural, Penco', precio: 300000, estado: 'REALIZADO',
        nota: nota('CIERRE BLOQUEADO: falta el % de Valentina. Contador: registrar el SALDO de $150.000 y la rendición de Valentina. Dueño: definir su % y cerrar la jornada.'),
        pagos: [['ADELANTO', 150000, dia(-12)]],
        personal: [['sebastian', 'cam', 20, 'SIN_GASTOS'], ['valentina', 'asis', null, 'PENDIENTE']],
      },
      {
        tipo: 'Charla de innovación', cliente: 'muni', fecha: dia(-5), ini: '10:00', fin: '13:00',
        dir: 'Auditorio Municipal, Penco', precio: 260000, estado: 'REALIZADO',
        nota: nota('LISTA PARA CERRAR: todo pagado, % definidos y rendiciones al día. Dueño: cerrar la jornada (no muestra advertencias).'),
        pagos: [['PAGO_TOTAL', 260000, dia(-9)]],
        personal: [['ana', 'cam', 20, 'RENDIDA'], ['matias', 'swi', 15, 'SIN_GASTOS']],
        gastos: [{ quien: 'ana', tipo_gasto: 'ALIMENTACION', monto: 8500, descripcion: 'Colación del equipo' }],
      },
      {
        tipo: 'Cicletada familiar', cliente: 'andes', fecha: dia(-4), ini: '09:00', fin: '12:00',
        dir: 'Costanera de Concepción', precio: 210000, estado: 'REALIZADO',
        nota: nota('CIERRE CON ADVERTENCIA: la rendición de Carlos está pendiente. El sistema avisa y pide confirmar antes de cerrar.'),
        pagos: [['PAGO_TOTAL', 210000, dia(-8)]],
        personal: [['carlos', 'cam', 20, 'PENDIENTE'], ['bruno', 'son', 15, 'SIN_GASTOS']],
      },

      // ============================ CONFIRMADOS ya terminados: MARCAR COMO REALIZADO ============================
      {
        tipo: 'Seminario empresarial', cliente: 'muni', fecha: dia(-3), ini: '09:00', fin: '13:00',
        dir: 'Auditorio Municipal, Penco', precio: 320000, estado: 'CONFIRMADO',
        nota: nota('BLOQUEADO: el Kit Terreno 04 salió hace 3 días y no vuelve (alerta de más de 24 h). Jefe: registrar el RETORNO; después el Dueño lo marca como realizado.'),
        pagos: [['PAGO_TOTAL', 320000, dia(-7)]],
        personal: [['carlos', 'cam'], ['sebastian', 'son']],
        salidas: [{ kit: 'k4', responsable: 'carlos', sale: '08:00' }],
        acuerdos: [{ ausp: 'rapidas', glosa: 'Mención al inicio y al cierre del seminario', tipo_aporte: 'DINERO', monto: 120000, menciones: 2, fecha: dia(-5), estado: 'VENCIDO' }],
      },
      {
        tipo: 'Torneo de pádel', cliente: 'andes', fecha: dia(-2), ini: '10:00', fin: '13:00',
        dir: 'Club de Pádel Andalué, San Pedro de la Paz', precio: 190000, estado: 'CONFIRMADO',
        nota: nota('LISTO para marcar como realizado: tiene personal y no usó kits.'),
        pagos: [['PAGO_TOTAL', 190000, dia(-6)]],
        personal: [['ana', 'cam'], ['bruno', 'son']],
      },
      {
        tipo: 'Peña folclórica', cliente: 'cultura', fecha: dia(-2), ini: '19:00', fin: '22:00',
        dir: 'Casa de la Cultura, Penco', precio: 230000, estado: 'CONFIRMADO',
        nota: nota('BLOQUEADO: tiene el Kit Alta Gama 03 reservado, pero nunca se registró su salida. El sistema no deja marcarlo como realizado.'),
        pagos: [['PAGO_TOTAL', 230000, dia(-6)]],
        personal: [['matias', 'swi'], ['valentina', 'asis']],
        kits: ['k3'],
      },
      {
        tipo: 'Partido liga amateur', cliente: 'andes', fecha: dia(-1), ini: '10:00', fin: '12:30',
        dir: 'Cancha Los Andes, Concepción', precio: 200000, estado: 'CONFIRMADO',
        nota: nota('LISTO para marcar como realizado: el kit ya volvió. El acuerdo de Jugos Tío Pepe está VENCIDO con un pago parcial: se puede declarar incobrable.'),
        pagos: [['PAGO_TOTAL', 200000, dia(-4)]],
        personal: [['ana', 'cam'], ['bruno', 'son']],
        salidas: [{ kit: 'k2', responsable: 'ana', sale: '08:30', vuelve: '13:15' }],
        acuerdos: [{ ausp: 'tiopepe', glosa: 'Jugos para el equipo y 2 menciones', tipo_aporte: 'DINERO', monto: 100000, menciones: 2, fecha: dia(-3), estado: 'VENCIDO', recibidos: [[40000, dia(-4)]] }],
      },
      {
        tipo: 'Exposición de arte local', cliente: 'cultura', fecha: dia(-1), ini: '11:00', fin: '14:00',
        dir: 'Galería Municipal, Penco', precio: 150000, estado: 'CONFIRMADO',
        nota: nota('BLOQUEADO: no tiene personal asignado, así que no se puede marcar como realizado.'),
        pagos: [['PAGO_TOTAL', 150000, dia(-5)]],
      },
      {
        tipo: 'Matrimonio Fuentes-Lagos', cliente: 'sur', fecha: dia(-1), ini: '16:00', fin: '23:00',
        dir: 'Centro de Eventos, Hualpén', precio: 520000, estado: 'CONFIRMADO',
        nota: nota('LISTO para marcar como realizado: el Kit Móvil 01 volvió anoche.'),
        pagos: [['ADELANTO', 260000, dia(-20)], ['SALDO', 260000, dia(-1)]],
        personal: [['carlos', 'cam'], ['matias', 'swi'], ['valentina', 'asis']],
        salidas: [{ kit: 'k1', responsable: 'matias', sale: '14:00', vuelve: '23:45' }],
      },

      // ============================ HOY (4 eventos) ============================
      {
        tipo: 'Misa aniversario parroquial', cliente: 'cultura', fecha: dia(0), ini: '09:00', fin: '11:00',
        dir: 'Parroquia San Juan Bautista, Penco', precio: 160000, estado: 'CONFIRMADO',
        nota: nota('el Kit Alta Gama 03 salió hoy en la mañana. Jefe: registrar el RETORNO (se puede marcar un equipo dañado, perdido o robado). Después, marcar como realizado.'),
        pagos: [['PAGO_TOTAL', 160000, dia(-4)]],
        personal: [['carlos', 'cam'], ['matias', 'swi']],
        salidas: [{ kit: 'k3', responsable: 'carlos', sale: '08:00' }],
      },
      {
        tipo: 'Clase abierta de zumba', cliente: 'andes', fecha: dia(0), ini: '12:00', fin: '14:00',
        dir: 'Gimnasio Los Andes, Concepción', precio: 120000, estado: 'CONFIRMADO',
        nota: nota('sin kits: después de las 14:00 queda LISTO para marcar como realizado.'),
        pagos: [['PAGO_TOTAL', 120000, dia(-3)]],
        personal: [['sebastian', 'son'], ['valentina', 'asis']],
      },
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
      {
        tipo: 'Bingo solidario', cliente: 'cultura', fecha: dia(0), ini: '16:00', fin: '22:00', registro: 2,
        dir: 'Sede Social Lord Cochrane, Penco', precio: 180000, estado: 'PENDIENTE_ADELANTO',
        nota: nota('se puede ELIMINAR: no tiene pagos, gastos, aportes ni salidas. Al eliminarlo (con un motivo) se libera a Daniela y el motivo queda en el historial.'),
        personal: [['daniela', 'asis']],
      },

      // ============================ MAÑANA (2 eventos) ============================
      {
        tipo: 'Reunión de directorio', cliente: 'muni', fecha: dia(1), ini: '09:00', fin: '11:00',
        dir: 'Municipalidad de Penco', precio: 110000, estado: 'CONFIRMADO',
        nota: nota('sin kits: después de las 11:00 queda listo para marcar como realizado.'),
        pagos: [['PAGO_TOTAL', 110000, dia(-2)]],
        personal: [['matias', 'swi']],
      },
      {
        tipo: 'Concierto escolar de fin de año', cliente: 'sanmartin', fecha: dia(1), ini: '16:00', fin: '20:00',
        dir: 'Gimnasio Colegio San Martín, Concepción', precio: 280000, estado: 'CONFIRMADO',
        nota: nota('Jefe: registrar la SALIDA del Kit Estándar 02 este día (antes de las 20:00) y el RETORNO después de las 20:00.'),
        pagos: [['PAGO_TOTAL', 280000, dia(-2)]],
        personal: [['carlos', 'cam'], ['sebastian', 'son'], ['valentina', 'asis']],
        kits: ['k2'],
        cambios: [{ campo: 'hora_inicio', antes: '17:00', despues: '16:00', motivo: 'El colegio adelantó el inicio del concierto', fecha: dia(-2) }],
      },

      // ============================ PASADO MAÑANA (5 eventos) ============================
      {
        tipo: 'Desayuno empresarial', cliente: 'muni', fecha: dia(2), ini: '08:00', fin: '10:00',
        dir: 'Hotel Terrado, Concepción', precio: 170000, estado: 'CONFIRMADO',
        nota: nota('1º del día. Salida del Kit Alta Gama 03 antes de las 10:00 y retorno después. Ese kit se vuelve a usar en la noche.'),
        pagos: [['PAGO_TOTAL', 170000, dia(-3)]],
        personal: [['ana', 'cam'], ['matias', 'swi']],
        kits: ['k3'],
      },
      {
        tipo: 'Charla de seguridad minera', cliente: 'cultura', fecha: dia(2), ini: '11:00', fin: '14:00',
        dir: 'Teatro Municipal, Penco', precio: 220000, estado: 'CONFIRMADO',
        nota: nota('2º del día. Salida y retorno del Kit Móvil 01. Asignar a Daniela avisa que no tiene disponibilidad ese día.'),
        pagos: [['ADELANTO', 110000, dia(-1)]],
        personal: [['carlos', 'cam'], ['valentina', 'asis']],
        kits: ['k1'],
      },
      {
        tipo: 'Torneo escolar de ajedrez', cliente: 'sanmartin', fecha: dia(2), ini: '15:00', fin: '18:00',
        dir: 'Biblioteca Colegio San Martín, Concepción', precio: 150000, estado: 'CONFIRMADO',
        nota: nota('3º del día. Salida y retorno del Kit Estándar 02.'),
        pagos: [['PAGO_TOTAL', 150000, dia(-2)]],
        personal: [['sebastian', 'son'], ['bruno', 'cam']],
        kits: ['k2'],
      },
      {
        tipo: 'Lanzamiento de libro', cliente: 'cultura', fecha: dia(2), ini: '16:00', fin: '19:00', registro: 5,
        dir: 'Librería Universitaria, Concepción', precio: 140000, estado: 'CONFIRMADO',
        nota: nota('4º del día, VACÍO. Choca en horario con el torneo de ajedrez: asignar a Sebastián o al Kit Estándar 02 debe avisar el choque.'),
        pagos: [['ADELANTO', 70000, dia(-2)]],
      },
      {
        tipo: 'Concierto de bandas emergentes', cliente: 'liga', fecha: dia(2), ini: '18:30', fin: '23:30',
        dir: 'Teatro Biobío, Concepción', precio: 400000, estado: 'PENDIENTE_ADELANTO',
        nota: nota('5º del día. Dura 5 h: el adelanto de $120.000 no llega al 50%. Usa de nuevo el Kit Alta Gama 03: su salida solo se puede registrar después del retorno del desayuno.'),
        pagos: [['ADELANTO', 120000, dia(-1)]],
        personal: [['ana', 'cam']],
        kits: ['k3'],
      },

      // ============================ En 3 días: CASO B ============================
      {
        clave: 'casoB',
        tipo: 'CASO B · Aniversario Club Los Andes', cliente: 'andes', fecha: dia(3), ini: '16:00', fin: '22:00',
        dir: 'Sede Club Los Andes, Concepción', precio: 300000, estado: 'PENDIENTE_ADELANTO', registro: 3,
        nota: nota('CASO B, desde cero: dura 6 h y no tiene pagos. Asignar personal y kit, registrar un acuerdo con un auspiciador No confiable (avisa) y el ADELANTO del 50% (pasa a Confirmado).'),
      },

      // ============================ Resto de la semana ============================
      {
        tipo: 'Feria navideña', cliente: 'muni', fecha: dia(4), ini: '11:00', fin: '15:00',
        dir: 'Plaza de Armas, Penco', precio: 350000, estado: 'CONFIRMADO', registro: 6,
        nota: nota('evento VACÍO (sin personal ni kits) para asignar en vivo.'),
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
