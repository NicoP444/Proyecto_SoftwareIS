// ============================================================================
//  npm run seed:todo  →  deja la base con el SET COMPLETO DE PRUEBAS de SixSeven.
//
//  Primero limpia (igual que seed:limpiar) y después crea, en orden:
//    1. Usuarios ............ exactamente 1 Dueño, 1 Contador y 1 Jefe técnico
//    2. Catálogo ............ roles, personal, clientes, 10 auspiciadores,
//                             7 kits y equipos de todas las categorías y estados
//    3. Meses anteriores .... hace 2 meses (cerrado) y el mes pasado (listo para cerrar)
//    4. Semana .............. desde hace 8 días a la próxima semana, con CASO A y CASO B
//
//  Todas las fechas son relativas al día en que se corre. Está pensado para
//  correrlo y probar ese mismo día y los dos siguientes. Ver seeders/README.md.
// ============================================================================
import 'dotenv/config';
import { prisma, HOY, dia } from './lib/base.js';
import { limpiarTodo } from './limpiar.js';
import sembrarUsuarios from './datos/01-usuarios.js';
import sembrarCatalogo from './datos/02-catalogo.js';
import sembrarMesesAnteriores from './datos/03-meses-anteriores.js';
import sembrarSemana from './datos/04-semana.js';

async function main() {
  await limpiarTodo();
  console.log('');

  const ctx = {};
  await sembrarUsuarios(ctx);
  await sembrarCatalogo(ctx);
  await sembrarMesesAnteriores(ctx);
  await sembrarSemana(ctx);

  const [eventos, acuerdos, historial] = await Promise.all([prisma.evento.count(), prisma.acuerdoAuspicio.count(), prisma.historialCambio.count()]);
  console.log(`\nListo: set de pruebas (${eventos} eventos · ${acuerdos} acuerdos · ${historial} cambios en el historial).`);
  console.log(`CASO A: evento #${ctx.casos.casoA.id_evento} (hoy) · CASO B: evento #${ctx.casos.casoB.id_evento} (en 3 días).`);
  console.log('Usuarios: admin@demo.com · contador@sixseven.cl · jefe@sixseven.cl (contraseña 123456)');

  // Los eventos de "este mes" parten 8 días atrás: si hoy es día 1 al 8, algunos caen en el mes
  // pasado y ese mes ya no se podrá cerrar hasta cerrar sus jornadas.
  if (dia(-8).slice(0, 7) !== dia(0).slice(0, 7)) {
    console.log(`\n⚠ Hoy es día ${HOY.getDate()}: algunos eventos de la semana pasada quedaron en el mes anterior.` +
      '\n  El cierre de ese mes se bloqueará hasta cerrar sus jornadas. Lo ideal es correr el set del día 9 en adelante.');
  }
}

main()
  .catch((e) => {
    console.error('\nError al crear el set de pruebas:', e.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
