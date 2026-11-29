// ============================================================================
//  Herramientas del set de pruebas (npm run seed:todo).
//  Igual que crearEvento() de base.js, pero además:
//    - un acuerdo puede tener VARIOS pagos (para el estado PARCIAL),
//    - el retorno de un kit puede traer equipos DAÑADOS, PERDIDOS o ROBADOS
//      (con su incidente, como lo hace retornoKit.service.js),
//    - deja el HISTORIAL DE CAMBIOS con el mismo formato que escribe el sistema,
//    - deja fecha_registro, fecha_asignacion y fecha_reserva con fechas reales.
// ============================================================================
import { prisma, HOY, dia, masDias, fechaDB, horaDB, momento, legible, remuneracion, evidencia } from './base.js';

const AHORA = new Date();

/** Nunca deja un registro "en el futuro": si el momento aún no llega, usa ahora */
const noFuturo = (fecha) => (fecha > AHORA ? AHORA : fecha);

/** Momento a partir de un día "AAAA-MM-DD" y una hora "HH:MM" que no pasa de ahora */
const cuando = (iso, hhmm) => noFuturo(momento(iso, hhmm));

/** Fila del historial de cambios (mismo formato que los services del sistema) */
export const hist = (tx, data) => tx.historialCambio.create({ data });

const TIPO_INCIDENTE = { DANADO: 'DANO', PERDIDO: 'PERDIDA', ROBADO: 'ROBO' };
const ETIQUETA = { DANADO: 'dañado', PERDIDO: 'perdido', ROBADO: 'robado' };

// ---------------------------------------------------------------------------
//  spec = {
//    tipo, cliente, fecha, ini, fin, dir, precio, estado, nota?, gastos_estimados?,
//    registro?:  días antes del evento en que se agendó (por defecto 14),
//    pagos?:     [[tipo_pago, monto, fecha]],
//    personal?:  [[trabajador, rol, porcentaje|null, estado_rendicion?, estado_pago?, fecha_pago?]],
//    gastos?:    [{ quien, tipo_gasto, monto, descripcion, origen?, destino? }],
//    kits?:      ['k1']  → reservados, sin salida,
//    salidas?:   [{ kit, responsable, sale, vuelve?, vuelveDiaSiguiente?, equipos?: [codigos],
//                   revision?: { CODIGO: { estado: 'DANADO'|'PERDIDO'|'ROBADO', valor?, obs } } }],
//    acuerdos?:  [{ ausp, glosa, tipo_aporte, monto, canje?, menciones?, fecha, estado,
//                   recibidos?: [[monto, fecha]], motivo? }],
//    cambios?:   [{ campo, antes, despues, motivo, fecha }]  → modificaciones del evento
//  }
// ---------------------------------------------------------------------------
export async function crearEventoPrueba(spec, ctx) {
  const realizado = ['REALIZADO', 'CERRADO'].includes(spec.estado);
  const ingresos = [
    ...(spec.pagos ?? []).map(([, , f]) => f),
    ...(spec.acuerdos ?? []).flatMap((a) => (a.recibidos ?? []).map(([, f]) => f)),
  ];
  const diaCierre = [spec.fecha, ...ingresos].sort().at(-1);
  const diaRegistro = [masDias(spec.fecha, -(spec.registro ?? 14)), ...(spec.pagos ?? []).map(([, , f]) => f)].sort()[0];
  const personal = (spec.personal ?? []).map(([quien, r, pct = null, rendicion, pago = 'POR_PAGAR', fechaPago]) => ({
    quien, r, pct, pago,
    rendicion: rendicion ?? (realizado ? 'SIN_GASTOS' : null),
    fechaPago: fechaPago ?? [masDias(spec.fecha, 3), masDias(diaCierre, 1)].sort().at(-1),
    monto: pct === null ? null : remuneracion(pct, spec.precio),
  }));
  const evidencias = [evidencia('seed-boleta-1.png'), evidencia('seed-boleta-2.png')];
  const horas = (Date.parse(`1970-01-01T${spec.fin}:00Z`) - Date.parse(`1970-01-01T${spec.ini}:00Z`)) / 3600000;

  return prisma.$transaction(async (tx) => {
    const evento = await tx.evento.create({
      data: {
        tipo: spec.tipo,
        fecha: fechaDB(spec.fecha),
        hora_inicio: horaDB(spec.ini),
        hora_termino: horaDB(spec.fin),
        direccion: spec.dir,
        precio_acordado: spec.precio,
        gastos_estimados: spec.gastos_estimados ?? 0,
        observaciones: spec.nota ? spec.nota.slice(0, 255) : null,
        estado: spec.estado,
        id_cliente: ctx.cli[spec.cliente].id_cliente,
        id_dueno: ctx.dueno.id_dueno,
        fecha_registro: cuando(diaRegistro, '09:30'),
      },
    });
    const id_evento = evento.id_evento;
    const { id_dueno } = ctx.dueno;
    const { id_contador } = ctx.contador;

    // ---- Pagos del cliente (y el paso a CONFIRMADO al llegar al 50%, RF-P1-10) ----
    let pagado = 0;
    let confirmado = horas < 5; // menos de 5 horas: nace CONFIRMADO
    for (const [tipo_pago, monto, fecha] of spec.pagos ?? []) {
      await tx.pagoCliente.create({
        data: { tipo_pago, monto, fecha: fechaDB(fecha), medio_pago: 'Transferencia', id_evento, id_contador },
      });
      pagado += monto;
      await hist(tx, {
        tabla_afectada: 'pago_cliente', dato: `evento #${id_evento}: pago del cliente`,
        valor_nuevo: `${tipo_pago} ${monto}`, id_contador, id_evento, fecha_hora: cuando(fecha, '11:00'),
      });
      if (!confirmado && pagado * 2 >= spec.precio) {
        confirmado = true;
        await hist(tx, {
          tabla_afectada: 'evento', dato: `evento #${id_evento}: estado`,
          valor_anterior: 'PENDIENTE_ADELANTO', valor_nuevo: 'CONFIRMADO', motivo: 'Adelanto del 50% recibido',
          id_contador, id_evento, fecha_hora: cuando(fecha, '11:01'),
        });
      }
    }

    // ---- Personal ----
    const asig = {};
    const diaAsig = masDias(diaRegistro, 1);
    for (const p of personal) {
      asig[p.quien] = await tx.asignacionPersonal.create({
        data: {
          id_evento, id_trabajador: ctx.trab[p.quien].id_trabajador, id_rol: ctx.rol[p.r].id_rol, id_dueno,
          porcentaje: p.pct, remuneracion: p.monto, estado_rendicion: p.rendicion, estado_pago: p.pago,
          fecha_asignacion: cuando(diaAsig, '10:00'),
        },
      });
      await hist(tx, {
        tabla_afectada: 'asignacion_personal', dato: `evento #${id_evento}: personal`,
        valor_nuevo: `${ctx.trab[p.quien].nombre} (${ctx.rol[p.r].nombre})`, motivo: 'Trabajador asignado al evento',
        id_dueno, id_evento, fecha_hora: cuando(diaAsig, '10:00'),
      });
      if (p.pct !== null) {
        const id = asig[p.quien].id_asignacion;
        const base = { tabla_afectada: 'asignacion_personal', motivo: 'Porcentaje definido al cerrar la jornada', id_dueno, id_evento, fecha_hora: cuando(spec.fecha, '23:30') };
        await hist(tx, { ...base, dato: `asignación #${id}: porcentaje`, valor_nuevo: String(p.pct) });
        await hist(tx, { ...base, dato: `asignación #${id}: remuneración`, valor_nuevo: String(p.monto) });
      }
      if (p.pago === 'PAGADA') {
        await tx.pagoRemuneracion.create({
          data: { fecha: fechaDB(p.fechaPago), monto: p.monto, medio_pago: 'Transferencia', id_asignacion: asig[p.quien].id_asignacion, id_contador },
        });
      }
    }

    // ---- Gastos rendidos ----
    let totalGastos = 0;
    for (const [i, g] of (spec.gastos ?? []).entries()) {
      totalGastos += g.monto;
      await tx.gastoEvento.create({
        data: {
          tipo_gasto: g.tipo_gasto, monto: g.monto, fecha: fechaDB(spec.fecha), descripcion: g.descripcion,
          origen: g.origen ?? null, destino: g.destino ?? null, evidencia: evidencias[i % evidencias.length],
          id_asignacion: asig[g.quien].id_asignacion, id_contador,
        },
      });
    }

    // ---- Kits reservados (sin salida) ----
    const reservar = async (k) => {
      const reserva = await tx.reservaKit.create({
        data: { id_evento, id_kit: ctx.kit[k].id_kit, id_dueno, fecha_reserva: cuando(diaAsig, '10:05') },
      });
      await hist(tx, {
        tabla_afectada: 'reserva_kit', dato: `evento #${id_evento}: kit`, valor_nuevo: ctx.kit[k].nombre,
        motivo: 'Kit asignado al evento', id_dueno, id_evento, fecha_hora: cuando(diaAsig, '10:05'),
      });
      return reserva;
    };
    for (const k of spec.kits ?? []) await reservar(k);

    // ---- Salidas y retornos (con incidentes, igual que retornoKit.service.js) ----
    let perdidas = 0;
    for (const s of spec.salidas ?? []) {
      const reserva = await reservar(s.kit);
      const diaVuelta = s.vuelveDiaSiguiente ? masDias(spec.fecha, 1) : spec.fecha;
      const salida = await tx.salidaKit.create({
        data: {
          id_reserva: reserva.id_reserva, id_asignacion: asig[s.responsable].id_asignacion, id_jefe: ctx.jefe.id_jefe,
          fecha_hora_salida: momento(spec.fecha, s.sale),
          fecha_hora_retorno: s.vuelve ? momento(diaVuelta, s.vuelve) : null,
        },
      });
      if (!s.vuelve) continue;
      // El incidente lleva el día del retorno, igual que retornoKit.service.js (que usa new Date()).
      // Así el historial del equipo queda en orden: salida → retorno → incidente.
      const diaIncidente = momento(diaVuelta, s.vuelve).toISOString().slice(0, 10);
      const codigos = s.equipos ?? ctx.equipos.filter((e) => e.kit === s.kit).map((e) => e.codigo);
      for (const codigo of codigos) {
        const eq = ctx.equipos.find((e) => e.codigo === codigo);
        const r = s.revision?.[codigo];
        await tx.revisa.create({
          data: { id_salida: salida.id_salida, codigo, estado_retorno: r?.estado ?? 'OPERATIVO', observacion: r?.obs ?? null },
        });
        if (!r) continue;
        const valor = r.valor ?? eq.valor_compra;
        perdidas += valor;
        await tx.incidente.create({
          data: {
            tipo: TIPO_INCIDENTE[r.estado], fecha: fechaDB(diaIncidente), valor, codigo,
            descripcion: r.obs ?? `Incidente reportado en retorno (${ETIQUETA[r.estado]})`,
            id_evento, id_trabajador: ctx.trab[s.responsable].id_trabajador, id_jefe: ctx.jefe.id_jefe,
          },
        });
      }
    }

    // ---- Acuerdos de auspicio (con uno o varios pagos) ----
    let aportes = 0;
    for (const a of spec.acuerdos ?? []) {
      const acuerdo = await tx.acuerdoAuspicio.create({
        data: {
          glosa: a.glosa, tipo_aporte: a.tipo_aporte, monto_comprometido: a.monto,
          descripcion_canje: a.canje ?? null, cant_menciones: a.menciones ?? null,
          fecha_comprometida: fechaDB(a.fecha), estado: a.estado, motivo_incobrable: a.motivo ?? null,
          id_auspiciador: ctx.ausp[a.ausp].id_auspiciador, id_evento, id_dueno,
        },
      });
      for (const [i, [monto, fecha]] of (a.recibidos ?? []).entries()) {
        aportes += monto;
        await tx.cumplimientoAporte.create({
          data: { id_acuerdo: acuerdo.id_acuerdo, nro_cumplimiento: i + 1, fecha: fechaDB(fecha), monto_recibido: monto, id_contador },
        });
      }
    }

    // ---- Modificaciones del evento (RF-P1-07) ----
    for (const c of spec.cambios ?? []) {
      await hist(tx, {
        tabla_afectada: 'evento', dato: `evento #${id_evento}: ${c.campo}`,
        valor_anterior: c.antes, valor_nuevo: c.despues, motivo: c.motivo,
        id_dueno, id_evento, fecha_hora: cuando(c.fecha, '12:00'),
      });
    }
    if (spec.gastos_estimados) {
      await hist(tx, {
        tabla_afectada: 'evento', dato: `evento #${id_evento}: gastos_estimados`,
        valor_anterior: '0', valor_nuevo: String(spec.gastos_estimados), motivo: 'Estimación de traslados y colaciones',
        id_dueno, id_evento, fecha_hora: cuando(diaAsig, '10:10'),
      });
    }

    // ---- Jornada cerrada: rentabilidad fija (misma fórmula que rentabilidad.service.js) ----
    if (spec.estado === 'CERRADO') {
      const rem = personal.reduce((s, p) => s + (p.monto ?? 0), 0);
      const resultado = spec.precio + aportes - rem - totalGastos - perdidas;
      const cierre = momento(diaCierre, diaCierre === spec.fecha ? '23:50' : '18:00');
      await tx.evento.update({ where: { id_evento }, data: { rentabilidad_final: resultado, fecha_cierre: cierre } });
      await hist(tx, { tabla_afectada: 'evento', dato: `evento #${id_evento}: estado`, valor_anterior: 'REALIZADO', valor_nuevo: 'CERRADO', id_dueno, id_evento, fecha_hora: cierre });
      await hist(tx, { tabla_afectada: 'evento', dato: `evento #${id_evento}: rentabilidad_final`, valor_nuevo: String(resultado), id_dueno, id_evento, fecha_hora: cierre });
    }
    return evento;
  });
}

/** Crea una lista de eventos e imprime una línea por cada uno */
export async function crearEventosPrueba(lista, ctx, titulo) {
  console.log(`\n${titulo}`);
  const creados = {};
  for (const spec of lista) {
    const ev = await crearEventoPrueba(spec, ctx);
    if (spec.clave) creados[spec.clave] = ev;
    console.log(`  ${legible(spec.fecha)}  #${String(ev.id_evento).padEnd(4)} ${spec.tipo.padEnd(40)} ${spec.estado}`);
  }
  return creados;
}

export { prisma, HOY, dia, masDias, fechaDB, momento, legible };
