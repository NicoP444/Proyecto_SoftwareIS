// ============================================================================
//  3. MESES ANTERIORES
//   - Hace 2 meses: eventos cerrados y el MES CONTABLE YA CERRADO
//     (para ver un resumen fijo y probar "Corregir mes cerrado").
//   - El mes pasado: TODOS los eventos con la jornada cerrada y el mes ABIERTO
//     → el Contador puede CERRAR ESE MES en vivo. Avisa (sin bloquear) que
//     hay una remuneración por pagar y acuerdos vencidos.
//  Aquí nacen las pérdidas de inventario, cada una en su orden real
//  (salida → retorno → incidente): CAM-008 dañada y luego dada de baja,
//  SWV-002 dañado y reparado, y la cámara ROBADA y el trípode PERDIDO del Kit Compacto 05.
// ============================================================================
import { prisma, mes } from '../lib/base.js';
import { crearEventosPrueba, momento } from '../lib/eventos.js';
import { cerrarMesContableService } from '../../src/services/cierreMes.service.js';

const GASTOS_FIJOS = [
  { descripcion: 'Arriendo de bodega de equipos', monto: 350000 },
  { descripcion: 'Internet y plataforma de streaming', monto: 45000 },
];

export async function gastosFijosDelMes({ anio, mes: m }, ctx, extra = []) {
  const mesContable = await prisma.mesContable.create({ data: { anio, mes: m } });
  for (const g of [...GASTOS_FIJOS, ...extra]) {
    await prisma.gastoFijo.create({ data: { ...g, id_mes: mesContable.id_mes, id_contador: ctx.contador.id_contador } });
  }
}

export default async function sembrarMesesAnteriores(ctx) {
  // ------------------------------- Hace 2 meses (se cierra) -------------------------------
  const m2 = mes(-2);
  await crearEventosPrueba(
    [
      {
        tipo: 'Final regional de fútbol', cliente: 'andes', fecha: m2.dia(12), ini: '15:00', fin: '17:30',
        dir: 'Estadio Municipal, Concepción', precio: 280000, estado: 'CERRADO',
        pagos: [['PAGO_TOTAL', 280000, m2.dia(9)]],
        personal: [['carlos', 'cam', 20, 'SIN_GASTOS', 'PAGADA'], ['sebastian', 'son', 15, 'SIN_GASTOS', 'PAGADA'], ['valentina', 'asis', 10, 'SIN_GASTOS', 'PAGADA']],
        // El Kit Móvil 01 llevaba entonces la cámara CAM-008, que volvió dañada (después se dio de baja)
        salidas: [{
          kit: 'k1', responsable: 'carlos', sale: '13:30', vuelve: '18:30',
          equipos: ['CAM-008', 'TRI-001', 'MIC-001', 'SWV-001', 'EQP-001'],
          revision: { 'CAM-008': { estado: 'DANADO', valor: 380000, obs: 'Cayó desde la tribuna: sensor con manchas y pantalla rota' } },
        }],
        acuerdos: [
          { ausp: 'espiga', glosa: 'Canje: colación para el equipo y mención en pantalla', tipo_aporte: 'CANJE', monto: 40000, canje: 'Colación para 4 personas', menciones: 2, fecha: m2.dia(12), estado: 'CUMPLIDO', recibidos: [[40000, m2.dia(12)]] },
          { ausp: 'rayo', glosa: 'Logo en el marcador y 3 menciones', tipo_aporte: 'DINERO', monto: 120000, menciones: 3, fecha: m2.dia(10), estado: 'INCOBRABLE', motivo: 'No pagó en la fecha comprometida y dejó de contestar los llamados.' },
        ],
      },
      {
        tipo: 'Licenciatura cuartos medios', cliente: 'sanmartin', fecha: m2.dia(24), ini: '11:00', fin: '14:00',
        dir: 'Gimnasio Colegio San Martín, Concepción', precio: 190000, estado: 'CERRADO',
        pagos: [['PAGO_TOTAL', 190000, m2.dia(20)]],
        personal: [['carlos', 'cam', 25, 'SIN_GASTOS', 'PAGADA'], ['valentina', 'asis', 10, 'SIN_GASTOS', 'PAGADA']],
      },
    ],
    ctx,
    `Hace 2 meses (${m2.mes}/${m2.anio}) · se cierra el mes contable`,
  );
  await gastosFijosDelMes(m2, ctx);
  const cierre = await cerrarMesContableService({ anio: m2.anio, mes: m2.mes, id_contador: ctx.contador.id_contador });
  await prisma.mesContable.update({ where: { id_mes: cierre.mes_contable.id_mes }, data: { fecha_cierre: momento(mes(-1).dia(5), '10:00') } });
  console.log(`  → Mes ${m2.mes}/${m2.anio} CERRADO · utilidad neta $${cierre.mes_contable.utilidad_neta.toLocaleString('es-CL')}`);

  // ------------------------------- El mes pasado (listo para cerrar) -------------------------------
  const m1 = mes(-1);
  await crearEventosPrueba(
    [
      {
        tipo: 'Copa universitaria de básquetbol', cliente: 'liga', fecha: m1.dia(6), ini: '17:00', fin: '20:00',
        dir: 'Gimnasio Universitario, Concepción', precio: 260000, estado: 'CERRADO',
        pagos: [['ADELANTO', 130000, m1.dia(1)], ['SALDO', 130000, m1.dia(7)]],
        personal: [['carlos', 'cam', 20, 'SIN_GASTOS', 'PAGADA'], ['sebastian', 'son', 15, 'SIN_GASTOS', 'PAGADA']],
        // El switch volvió dañado; se reparó y hoy está Operativo (el kit volvió a Disponible)
        salidas: [{
          kit: 'k2', responsable: 'carlos', sale: '15:30', vuelve: '20:40',
          revision: { 'SWV-002': { estado: 'DANADO', valor: 45000, obs: 'Puerto HDMI suelto; se envió a reparar y volvió a operar' } },
        }],
        // Pagó en dos cuotas: el segundo pago completa el acuerdo
        acuerdos: [{ ausp: 'cafe', glosa: 'Mención en pantalla y logo en el marcador', tipo_aporte: 'DINERO', monto: 100000, menciones: 4, fecha: m1.dia(8), estado: 'CUMPLIDO', recibidos: [[60000, m1.dia(5)], [40000, m1.dia(8)]] }],
      },
      {
        tipo: 'Matrimonio Soto-Pérez', cliente: 'sur', fecha: m1.dia(17), ini: '15:00', fin: '22:00',
        dir: 'Viña Santa Cruz, Chiguayante', precio: 480000, estado: 'CERRADO',
        nota: 'Pérdida de inventario: robaron la cámara CAM-005 y se perdió el trípode TRI-005 en el desmontaje.',
        pagos: [['ADELANTO', 240000, m1.dia(3)], ['SALDO', 240000, m1.dia(18)]],
        // Valentina quedó POR PAGAR: el cierre de mes lo avisa (no bloquea)
        personal: [['carlos', 'cam', 18, 'RENDIDA', 'PAGADA'], ['matias', 'swi', 12, 'SIN_GASTOS', 'PAGADA'], ['valentina', 'asis', 10, 'SIN_GASTOS', 'POR_PAGAR']],
        gastos: [
          { quien: 'carlos', tipo_gasto: 'PEAJE', monto: 3500, descripcion: 'Peaje ruta a Chiguayante' },
          { quien: 'carlos', tipo_gasto: 'ALIMENTACION', monto: 9000, descripcion: 'Colación del equipo' },
        ],
        salidas: [{
          // El kit volvió a bodega a la mañana siguiente y ahí se revisó
          kit: 'k5', responsable: 'matias', sale: '13:00', vuelve: '09:30', vuelveDiaSiguiente: true,
          revision: {
            'CAM-005': { estado: 'ROBADO', obs: 'Robada del vehículo durante el desmontaje; se hizo la denuncia' },
            'TRI-005': { estado: 'PERDIDO', obs: 'No apareció al cargar los equipos al final de la jornada' },
          },
        }],
        acuerdos: [{ ausp: 'rapidas', glosa: 'Logo en la transmisión del matrimonio', tipo_aporte: 'DINERO', monto: 150000, menciones: 2, fecha: m1.dia(15), estado: 'INCOBRABLE', motivo: 'Prometió el aporte sin contrato y nunca pagó.' }],
      },
      {
        tipo: 'Torneo de vóleibol', cliente: 'andes', fecha: m1.dia(25), ini: '10:00', fin: '14:00',
        dir: 'Polideportivo Los Andes, Concepción', precio: 220000, estado: 'CERRADO',
        pagos: [['PAGO_TOTAL', 220000, m1.dia(22)]],
        personal: [['carlos', 'cam', 20, 'SIN_GASTOS', 'PAGADA'], ['ana', 'son', 15, 'SIN_GASTOS', 'PAGADA']],
        // Canje que llegó dos semanas tarde (por eso Zapatillas Veloz es No confiable)
        acuerdos: [{ ausp: 'veloz', glosa: 'Canje: premios para el torneo y mención', tipo_aporte: 'CANJE', monto: 45000, canje: '2 pares de zapatillas para la premiación', menciones: 2, fecha: m1.dia(10), estado: 'CUMPLIDO', recibidos: [[45000, m1.dia(24)]] }],
      },
    ],
    ctx,
    `El mes pasado (${m1.mes}/${m1.anio}) · todo cerrado, listo para que el Contador cierre el mes`,
  );
  await gastosFijosDelMes(m1, ctx, [{ descripcion: 'Mantención de cámaras', monto: 80000 }]);
}
