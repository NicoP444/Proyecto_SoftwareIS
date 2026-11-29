// ============================================================================
//  2. CATÁLOGO: roles, personal, clientes, 10 auspiciadores, 7 kits y 40 equipos.
//
//  Equipos: hay de las 5 categorías (también OTRO: luces, monitor, mochila 4G,
//  drone, cable y batería) y de los 5 estados. Su estado final calza con lo que
//  cuentan las salidas, retornos e incidentes de los eventos (03 y 04), así el
//  historial de cada equipo se ve completo y en orden:
//    compra → salida → retorno → incidente → baja.
//  Los códigos siguen el formato que genera el sistema (CAM, TRI, MIC, SWV, EQP).
// ============================================================================
import { prisma, dia, mes, fechaDB, rut } from '../lib/base.js';
import { hist, momento } from '../lib/eventos.js';

export const ROLES = {
  cam: { nombre: 'Camarógrafo Principal', pct: 20 },
  son: { nombre: 'Operador de Sonido', pct: 15 },
  swi: { nombre: 'Operador de Switch', pct: 15 },
  asis: { nombre: 'Asistente de Transmisión', pct: 10 },
};

// disp: bloques [desde, hasta] en días relativos a hoy
export const TRABAJADORES = {
  carlos: { nombre: 'Carlos Carrasco', telefono_whatsapp: '+56912345678', correo: 'carlos@sixseven.cl', roles: ['cam', 'swi'], disp: [[-150, 150]] },
  sebastian: { nombre: 'Sebastián Morales', telefono_whatsapp: '+56987654321', correo: 'sebastian@sixseven.cl', roles: ['son', 'cam'], disp: [[-150, 150]] },
  valentina: { nombre: 'Valentina Henríquez', telefono_whatsapp: '+56955443322', correo: 'valentina@sixseven.cl', roles: ['asis', 'son'], disp: [[-150, 150]] },
  ana: { nombre: 'Ana Fuentes', telefono_whatsapp: '+56971110001', correo: 'ana@sixseven.cl', roles: ['cam', 'son'], disp: [[-150, 150]] },
  bruno: { nombre: 'Bruno Díaz', telefono_whatsapp: '+56971110002', correo: 'bruno@sixseven.cl', roles: ['son', 'cam'], disp: [[-150, 150]] },
  matias: { nombre: 'Matías Soto', telefono_whatsapp: '+56987654324', correo: 'matias@sixseven.cl', roles: ['swi', 'asis'], disp: [[-150, 150]] },
  // Disponible solo hasta mañana: al asignarla desde pasado mañana el sistema avisa
  daniela: { nombre: 'Daniela Rojas', telefono_whatsapp: '+56971110003', roles: ['asis'], disp: [[-60, 1]] },
  esteban: { nombre: 'Esteban Mora', telefono_whatsapp: '+56971110005', roles: ['son'], disp: [[-150, 150]], estado: 'LICENCIA' },
  fernanda: { nombre: 'Fernanda Ruiz', telefono_whatsapp: '+56971110006', roles: ['asis'], disp: [[-150, 150]], estado: 'INACTIVO' },
};

export const CLIENTES = {
  andes: { rut: rut('11111111'), nombre: 'Club Deportivo Los Andes', contacto: 'Roberto Paredes', telefono: '+56911111111', correo: 'contacto@losandes.cl' },
  muni: { rut: rut('12345678'), nombre: 'Municipalidad de Penco', contacto: 'Claudia Navarrete', telefono: '+56922222222', correo: 'eventos@munipenco.cl' },
  sanmartin: { rut: rut('15234567'), nombre: 'Colegio San Martín', contacto: 'Jorge Espinoza', telefono: '+56933333333' },
  sur: { rut: rut('17890123'), nombre: 'Productora Sur Eventos', contacto: 'Daniela Vidal', telefono: '+56944444444', correo: 'contacto@surevento.cl' },
  liga: { rut: rut('18765432'), nombre: 'Liga Universitaria del Biobío', contacto: 'Andrea Muñoz', telefono: '+56955555555', correo: 'liga@universitaria.cl' },
  cultura: { rut: rut('65432109'), nombre: 'Corporación Cultural Penco', contacto: 'María José Lagos', telefono: '+56962223344', correo: 'cultura@penco.cl' },
  // Sin eventos: se puede eliminar
  junta: { rut: rut('65111222'), nombre: 'Junta de Vecinos Pedro de Valdivia', contacto: 'Luis Cárcamo', telefono: '+56965556677' },
};

// ---- 10 auspiciadores: 6 confiables y 4 no confiables (con su motivo) ----
const noConfiable = (motivo) => ({ clasificacion: 'NO_CONFIABLE', motivo_clasificacion: motivo });
const confiable = (motivo) => ({ clasificacion: 'CONFIABLE', motivo_clasificacion: motivo });
export const AUSPICIADORES = {
  cafe: { nombre: 'Café Puerto Sur', rubro: 'Cafetería', contacto: 'Rocío Medina', telefono: '+56981110001', ...confiable('Pagó completo en todos sus acuerdos, aunque a veces en dos cuotas.') },
  radio: { nombre: 'Radio Bío Sonora', rubro: 'Radio', contacto: 'Hugo Saavedra', telefono: '+56981110002', ...confiable('Cumple los canjes de difusión radial en la fecha acordada.') },
  espiga: { nombre: 'Panadería La Espiga', rubro: 'Panadería', contacto: 'Hernán Vidal', telefono: '+56911000013' },
  fuerzasur: { nombre: 'Gimnasio Fuerza Sur', rubro: 'Gimnasio', contacto: 'Cristóbal Mella', telefono: '+56911000015' },
  tornillo: { nombre: 'Ferretería El Tornillo', rubro: 'Ferretería', contacto: 'Marcela Ibarra', telefono: '+56911000014' },
  automotora: { nombre: 'Automotora Penco Motors', rubro: 'Automotora', contacto: 'Patricio Leal', telefono: '+56911000021' },
  rayo: { nombre: 'Energética Rayo Azul', rubro: 'Bebidas energéticas', contacto: 'Jonathan Cárdenas', telefono: '+56911000016', ...noConfiable('No pagó el aporte de septiembre y dejó de responder los llamados.') },
  rapidas: { nombre: 'Inversiones Rápidas Ltda.', rubro: 'Préstamos', contacto: 'Mauricio Leiva', telefono: '+56981110003', ...noConfiable('Prometió aportes en dinero sin contrato y no pagó en la fecha comprometida dos veces.') },
  veloz: { nombre: 'Zapatillas Veloz', rubro: 'Calzado deportivo', contacto: 'Karen Olivares', telefono: '+56911000018', ...noConfiable('Entregó el canje del torneo con dos semanas de atraso.') },
  tiopepe: { nombre: 'Jugos Tío Pepe', rubro: 'Jugos naturales', contacto: 'José Pérez', telefono: '+56911000019', ...noConfiable('Pidió una rebaja después del evento y solo pagó una parte del aporte.') },
};

// ---- 7 kits: 3 disponibles, 2 en terreno y 2 incompletos ----
export const KITS = {
  k1: { nombre: 'Kit Móvil 01', nivel: 'BASICO', recargo_pct: 0, estado: 'DISPONIBLE' },
  k2: { nombre: 'Kit Multicámara 02', nivel: 'ESTANDAR', recargo_pct: 10, estado: 'DISPONIBLE' },
  k3: { nombre: 'Kit Alta Gama 03', nivel: 'ALTA_GAMA', recargo_pct: 20, estado: 'DISPONIBLE' },
  k4: { nombre: 'Kit Estudio 04', nivel: 'ESTANDAR', recargo_pct: 10, estado: 'EN_TERRENO' }, // salió ayer al matrimonio y aún no vuelve
  k5: { nombre: 'Kit Compacto 05', nivel: 'BASICO', recargo_pct: 0, estado: 'INCOMPLETO' }, // le robaron la cámara y perdió el trípode en octubre
  k6: { nombre: 'Kit Gimnasio 06', nivel: 'ESTANDAR', recargo_pct: 5, estado: 'INCOMPLETO' }, // volvió con el micrófono dañado
  k7: { nombre: 'Kit Terreno 07', nivel: 'BASICO', recargo_pct: 0, estado: 'EN_TERRENO' }, // salió el jueves y no vuelve (alerta)
};

// compra: fecha de compra · baja: [fecha, motivo] · cambioValor: [valorAnterior, fecha, motivo]
const eq = (codigo, nombre, categoria, marca, modelo, valor_compra, kit, extra = {}) => ({ codigo, nombre, categoria, marca, modelo, valor_compra, kit, ...extra });
const VIEJO = dia(-320);
export const EQUIPOS = [
  // Kit Móvil 01 (la cámara se compró en octubre para reemplazar a CAM-010)
  eq('CAM-001', 'Cámara Sony FX3', 'CAMARA', 'Sony', 'FX3', 3500000, 'k1', { compra: mes(-1).dia(3) }),
  eq('TRI-001', 'Trípode Manfrotto 055', 'TRIPODE', 'Manfrotto', '055', 350000, 'k1'),
  eq('MIC-001', 'Micrófono Rode Wireless GO II', 'MICROFONO', 'Rode', 'Wireless GO II', 280000, 'k1'),
  eq('SWV-001', 'Switch ATEM Mini', 'SWITCH_VIDEO', 'Blackmagic', 'ATEM Mini', 450000, 'k1'),
  eq('EQP-001', 'Panel LED Godox', 'OTRO', 'Godox', 'LEDP260C', 120000, 'k1'),

  // Kit Multicámara 02 (dos cámaras y un monitor)
  eq('CAM-002', 'Cámara Blackmagic Pocket 6K', 'CAMARA', 'Blackmagic', 'Pocket 6K', 2100000, 'k2'),
  eq('CAM-003', 'Cámara Panasonic HC-X2', 'CAMARA', 'Panasonic', 'HC-X2', 1900000, 'k2'),
  eq('TRI-002', 'Trípode Benro A373F', 'TRIPODE', 'Benro', 'A373F', 250000, 'k2', { cambioValor: [220000, dia(-40), 'Se ingresó sin el cabezal fluido incluido en la factura'] }),
  eq('MIC-002', 'Micrófono Sennheiser EW-DP', 'MICROFONO', 'Sennheiser', 'EW-DP', 320000, 'k2'),
  eq('SWV-002', 'Switch ATEM Mini Pro', 'SWITCH_VIDEO', 'Blackmagic', 'ATEM Mini Pro', 650000, 'k2'),
  eq('EQP-002', 'Monitor de campo Feelworld', 'OTRO', 'Feelworld', 'F6 Plus', 160000, 'k2'),

  // Kit Alta Gama 03
  eq('CAM-004', 'Cámara Canon R6 Mark II', 'CAMARA', 'Canon', 'R6 Mark II', 2600000, 'k3', { cambioValor: [2400000, dia(-25), 'Se corrigió el valor: la factura incluía el lente kit'] }),
  eq('TRI-003', 'Trípode Sachtler Flowtech', 'TRIPODE', 'Sachtler', 'Flowtech 75', 520000, 'k3'),
  eq('MIC-003', 'Micrófono Shure MV88+', 'MICROFONO', 'Shure', 'MV88+', 250000, 'k3'),
  eq('SWV-003', 'Switch Roland V-1HD', 'SWITCH_VIDEO', 'Roland', 'V-1HD', 900000, 'k3'),
  eq('EQP-003', 'Mochila de transmisión LiveU Solo', 'OTRO', 'LiveU', 'Solo', 1800000, 'k3'),

  // Kit Estudio 04 (en terreno desde ayer)
  eq('CAM-005', 'Cámara Sony PXW-Z90', 'CAMARA', 'Sony', 'PXW-Z90', 2300000, 'k4'),
  eq('TRI-004', 'Trípode Sachtler Ace M', 'TRIPODE', 'Sachtler', 'Ace M', 420000, 'k4'),
  eq('MIC-004', 'Micrófono Sennheiser MKE 600', 'MICROFONO', 'Sennheiser', 'MKE 600', 290000, 'k4'),
  eq('SWV-004', 'Switch ATEM Mini Pro ISO', 'SWITCH_VIDEO', 'Blackmagic', 'Mini Pro ISO', 780000, 'k4'),

  // Kit Compacto 05 (INCOMPLETO: cámara ROBADA y trípode PERDIDO en el Matrimonio Soto-Pérez de octubre)
  eq('CAM-006', 'Cámara Canon XA60', 'CAMARA', 'Canon', 'XA60', 1200000, 'k5', { estado: 'ROBADO' }),
  eq('TRI-005', 'Trípode Manfrotto 502', 'TRIPODE', 'Manfrotto', '502', 310000, 'k5', { estado: 'PERDIDO' }),
  eq('MIC-005', 'Micrófono Rode NTG4+', 'MICROFONO', 'Rode', 'NTG4+', 260000, 'k5'),
  eq('SWV-005', 'Switch Roland V-02HD', 'SWITCH_VIDEO', 'Roland', 'V-02HD', 520000, 'k5'),

  // Kit Gimnasio 06 (INCOMPLETO: micrófono DAÑADO en la Gala municipal; se puede rehabilitar)
  eq('CAM-007', 'Cámara Sony HXR-NX80', 'CAMARA', 'Sony', 'HXR-NX80', 1700000, 'k6'),
  eq('TRI-006', 'Trípode Benro S8 Pro', 'TRIPODE', 'Benro', 'S8 Pro', 380000, 'k6'),
  eq('MIC-006', 'Micrófono Shure VP83F', 'MICROFONO', 'Shure', 'VP83F', 330000, 'k6', { estado: 'DANADO' }),
  eq('SWV-006', 'Switch ATEM Mini Extreme', 'SWITCH_VIDEO', 'Blackmagic', 'Mini Extreme', 1100000, 'k6'),

  // Kit Terreno 07 (salió el jueves y no ha vuelto)
  eq('CAM-008', 'Cámara Panasonic AG-CX10', 'CAMARA', 'Panasonic', 'AG-CX10', 1500000, 'k7'),
  eq('TRI-007', 'Trípode Manfrotto Befree', 'TRIPODE', 'Manfrotto', 'Befree', 180000, 'k7'),
  eq('MIC-007', 'Micrófono Boya BY-WM4', 'MICROFONO', 'Boya', 'BY-WM4', 90000, 'k7'),
  eq('SWV-007', 'Switch Roland V-02HD MK II', 'SWITCH_VIDEO', 'Roland', 'V-02HD MK II', 600000, 'k7'),

  // Repuestos en bodega, comprados hace poco: alcanzan para ARMAR UN KIT NUEVO en vivo
  eq('CAM-009', 'Cámara Sony ZV-E10', 'CAMARA', 'Sony', 'ZV-E10', 750000, null, { compra: dia(-12) }),
  eq('TRI-008', 'Trípode Ulanzi MT-79', 'TRIPODE', 'Ulanzi', 'MT-79', 95000, null, { compra: dia(-12) }),
  eq('MIC-008', 'Micrófono corbatero Sony ECM-W2BT', 'MICROFONO', 'Sony', 'ECM-W2BT', 190000, null, { compra: dia(-12) }),
  eq('SWV-008', 'Switch ATEM Mini Pro', 'SWITCH_VIDEO', 'Blackmagic', 'ATEM Mini Pro', 640000, null, { compra: dia(-12) }),
  eq('EQP-004', 'Drone DJI Mini 4 Pro', 'OTRO', 'DJI', 'Mini 4 Pro', 990000, null, { compra: dia(-5) }),
  eq('EQP-005', 'Cable HDMI 20 m', 'OTRO', 'Ugreen', 'HD119', 35000, null, { compra: dia(-5) }),
  // Sin ningún uso: es el único que se puede ELIMINAR definitivamente
  eq('EQP-006', 'Batería V-Mount 150 Wh', 'OTRO', 'SmallRig', 'VB150', 210000, null, { compra: dia(-2) }),

  // DADO DE BAJA: se dañó en la Final regional de septiembre y repararla costaba más que una nueva
  eq('CAM-010', 'Cámara Canon XA11', 'CAMARA', 'Canon', 'XA11', 900000, null, {
    estado: 'DADO_DE_BAJA', baja: [mes(-1).dia(2), 'Sensor dañado en la Final regional; la reparación cuesta más que una cámara nueva'],
  }),
];

export default async function sembrarCatalogo(ctx) {
  ctx.rol = {};
  for (const [k, r] of Object.entries(ROLES)) {
    ctx.rol[k] = await prisma.rolTrabajo.create({ data: { nombre: r.nombre, porcentaje_referencial: r.pct, id_dueno: ctx.dueno.id_dueno } });
  }

  ctx.trab = {};
  for (const [k, t] of Object.entries(TRABAJADORES)) {
    ctx.trab[k] = await prisma.trabajador.create({
      data: { nombre: t.nombre, telefono_whatsapp: t.telefono_whatsapp, correo: t.correo ?? null, estado: t.estado ?? 'ACTIVO', id_dueno: ctx.dueno.id_dueno },
    });
    for (const r of t.roles) {
      await prisma.desempena.create({ data: { id_trabajador: ctx.trab[k].id_trabajador, id_rol: ctx.rol[r].id_rol } });
    }
    for (const [i, [desde, hasta]] of t.disp.entries()) {
      await prisma.disponibilidad.create({
        data: { id_trabajador: ctx.trab[k].id_trabajador, nro_bloque: i + 1, fecha_inicio: fechaDB(dia(desde)), fecha_termino: fechaDB(dia(hasta)), id_dueno: ctx.dueno.id_dueno },
      });
    }
  }

  ctx.cli = {};
  for (const [k, c] of Object.entries(CLIENTES)) {
    ctx.cli[k] = await prisma.cliente.create({ data: { ...c, id_dueno: ctx.dueno.id_dueno } });
  }

  ctx.ausp = {};
  for (const [k, a] of Object.entries(AUSPICIADORES)) {
    ctx.ausp[k] = await prisma.auspiciador.create({ data: { clasificacion: 'CONFIABLE', ...a, id_dueno: ctx.dueno.id_dueno } });
  }

  ctx.kit = {};
  for (const [k, kit] of Object.entries(KITS)) {
    ctx.kit[k] = await prisma.kit.create({ data: { ...kit, id_jefe: ctx.jefe.id_jefe } });
  }
  for (const e of EQUIPOS) {
    await prisma.equipo.create({
      data: {
        codigo: e.codigo, nombre: e.nombre, categoria: e.categoria, marca: e.marca, modelo: e.modelo,
        valor_compra: e.valor_compra, fecha_compra: fechaDB(e.compra ?? VIEJO),
        estado: e.estado ?? 'OPERATIVO',
        motivo_baja: e.baja ? e.baja[1] : null, fecha_baja: e.baja ? fechaDB(e.baja[0]) : null,
        id_kit: e.kit ? ctx.kit[e.kit].id_kit : null, id_jefe: ctx.jefe.id_jefe,
      },
    });
    // Cambio de valor de compra (RF-P5-02): mismo registro que deja equipo.service.js
    if (e.cambioValor) {
      const [antes, fecha, motivo] = e.cambioValor;
      await hist(prisma, {
        tabla_afectada: 'equipo', dato: `valor_compra - ${e.codigo}`, valor_anterior: String(antes),
        valor_nuevo: String(e.valor_compra), motivo: `${motivo} (${e.codigo})`.slice(0, 255), fecha_hora: momento(fecha, '15:20'),
      });
    }
  }
  ctx.equipos = EQUIPOS;

  const porEstado = EQUIPOS.reduce((m, e) => ({ ...m, [e.estado ?? 'OPERATIVO']: (m[e.estado ?? 'OPERATIVO'] ?? 0) + 1 }), {});
  console.log(
    `\nCatálogo: ${Object.keys(ROLES).length} roles · ${Object.keys(TRABAJADORES).length} trabajadores · ${Object.keys(CLIENTES).length} clientes · ` +
      `${Object.keys(AUSPICIADORES).length} auspiciadores · ${Object.keys(KITS).length} kits · ${EQUIPOS.length} equipos`,
  );
  console.log(`  Equipos por estado: ${Object.entries(porEstado).map(([k, v]) => `${k} ${v}`).join(' · ')}`);
}
