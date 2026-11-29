# Set de pruebas de SixSeven: probar el sistema completo en vivo

```bash
cd server
npm run seed:todo      # borra todo y carga el set de pruebas completo
npm run seed:limpiar   # deja la base vacía (solo conserva los usuarios)
```

> ⚠️ `seed:todo` borra **todo** lo que haya en la base (también lo creado a mano) y deja **solo 3 usuarios**. Úsalo en la base de pruebas.
> Las fechas son **relativas al día en que lo corres**. Está pensado para correrlo y probar ese día y los dos siguientes.
> Ejemplo de esta guía: se corre el **domingo 29/11** → "hoy" = domingo, "mañana" = lunes 30/11, "pasado mañana" = martes 01/12.

## Usuarios (contraseña `123456`)

| Correo | Rol |
|---|---|
| admin@demo.com | Dueño |
| contador@sixseven.cl | Contador |
| jefe@sixseven.cl | Jefe técnico |

## Qué deja creado

| Módulo | Contenido |
|---|---|
| Personal | 4 roles y 9 trabajadores. Daniela solo tiene disponibilidad hasta mañana, Esteban está con licencia y Fernanda inactiva |
| Clientes | 7. La Junta de Vecinos no tiene eventos (se puede eliminar) |
| Auspiciadores | 10: 6 **Confiables** y 4 **No confiables** con su motivo (Rayo Azul, Inversiones Rápidas, Zapatillas Veloz, Jugos Tío Pepe) |
| Acuerdos | 11, con los 5 estados: 2 **Pendientes**, 1 **Parcial**, 4 **Cumplidos** (uno pagado en 2 cuotas), 2 **Vencidos** (uno con pago parcial), 2 **Incobrables** |
| Equipos | 40, de las 5 categorías. En la categoría Otro hay panel LED, monitor, mochila LiveU, drone, cable HDMI y batería. Están los 5 estados: 36 Operativos, MIC-006 **Dañado**, TRI-005 **Perdido**, CAM-006 **Robado** y CAM-010 **Dado de baja** |
| Repuestos | CAM-009, TRI-008, MIC-008 y SWV-008 (alcanzan para **crear un kit nuevo**), además de EQP-004, EQP-005 y EQP-006 |
| Kits | 7: **Disponibles** el 01, 02 y 03; **En terreno** el 04 y el 07; **Incompletos** el 05 (cámara robada y trípode perdido) y el 06 (micrófono dañado) |
| Meses | Hace 2 meses **cerrado**. El mes pasado, con todas sus jornadas cerradas y **listo para cerrar**. El mes actual, abierto |
| Historial | Pagos, cambios de estado, asignaciones, kits, porcentajes, cierres de jornada, cambios de hora y 2 cambios de **valor de compra** (TRI-002 y CAM-004) |

### Agenda (ejemplo con el domingo 29/11 como "hoy")

| Día | Evento | Estado | Para qué está |
|---|---|---|---|
| Sáb 21/11 | Gala aniversario municipal | Cerrado | Volvió con MIC-006 dañado; Bruno sigue **por pagar** |
| Lun 23/11 | Seminario de emprendimiento | Realizado | Jornada por cerrar: falta el saldo, la rendición de Valentina y su % |
| Jue 26/11 | Seminario empresarial | Confirmado | **Kit Terreno 07 sin retorno hace más de 24 h** (alerta). Acuerdo Vencido |
| Sáb 28/11 | Partido liga amateur | Confirmado | Kit ya volvió: **listo para marcar como realizado**. Acuerdo Vencido con pago parcial |
| Sáb 28/11 | Matrimonio Fuentes-Lagos | Confirmado | **Kit Estudio 04 en terreno**: registrar el retorno hoy |
| **Dom 29/11** | **CASO A · Transmisión en vivo** (18:00–21:00) | Confirmado | Flujo completo de hoy |
| Lun 30/11 | Concierto escolar de fin de año (16:00–20:00) | Confirmado | Salida y retorno del Kit Multicámara 02 |
| Mar 01/12 | Charla de seguridad minera (15:00–19:00) | Confirmado | Salida y retorno del Kit Alta Gama 03 |
| **Mié 02/12** | **CASO B · Aniversario Club Los Andes** (16:00–22:00) | Pendiente de adelanto | Flujo desde cero |
| Jue 03/12 | Feria navideña | Confirmado | **Vacío**: sin personal ni kits |
| Vie 04/12 | Final interescolar de futsal | Confirmado | Acuerdo Pendiente (canje) |
| Sáb 05/12 | Matrimonio Rojas-Muñoz | Pendiente de adelanto | Acuerdo **Parcial**: faltan $120.000 |
| Dom 06 y Lun 07/12 | — | — | **Días libres** para crear eventos |
| Mié 09/12 | Cena de gala de la liga | Confirmado | Vacío |

Cada evento de prueba explica en su **observación** qué probar.

---

## CASO A: flujo completo, hoy (evento 18:00–21:00)

Ya tiene: adelanto de $120.000, Ana (camarógrafa) y Bruno (sonido), el Kit Móvil 01 reservado y un acuerdo **Pendiente** de Gimnasio Fuerza Sur por $60.000.

| # | Quién | Qué hacer | Resultado esperado |
|---|---|---|---|
| 1 | Contador | Registrar el **SALDO** de $120.000 | Saldo pendiente $0 |
| 2 | Jefe técnico | **Salida de kits**: Kit Móvil 01, responsable Ana Fuentes (antes de las 21:00) | Kit **En terreno** |
| 3 | Contador | Auspiciadores: registrar **$30.000** de Gimnasio Fuerza Sur | Acuerdo **Parcial** |
| 4 | Contador | Registrar los otros **$30.000** | Acuerdo **Cumplido**. Un tercer pago se rechaza porque excede el saldo |
| 5 | Jefe técnico | Después de las 21:00, **Retorno**: EQP-001 (panel LED) como **Dañado**, costo $25.000, y el resto Operativo | Incidente creado, panel Dañado, kit **Incompleto** |
| 6 | Dueño | **Marcar como realizado** | Estado Realizado; rendiciones Pendientes |
| 7 | Contador | Gasto de Bruno (movilización $8.000 con boleta) y marcar las rendiciones | Rendiciones al día |
| 8 | Dueño | Definir el % de Ana (20) y de Bruno (15) | Remuneraciones de $48.000 y $36.000 |
| 9 | Dueño | **Cerrar la jornada** | 240.000 + 60.000 − 84.000 − 8.000 − 25.000 = **$183.000** |
| 10 | Contador | Pagar las dos remuneraciones | Por pagar → Pagada |
| 11 | Jefe técnico | Historial de **EQP-001** y luego **Modificar equipo → Operativo** | Compra → salida → retorno dañado → incidente. Al rehabilitarlo, el Kit Móvil 01 vuelve a Disponible |

## CASO B: desde cero (evento en 3 días, 16:00–22:00)

Dura 6 horas, no tiene pagos, ni personal, ni kits.

| # | Quién | Qué hacer | Resultado esperado |
|---|---|---|---|
| 1 | Dueño | Consultar el personal disponible para ese horario | Daniela **Sin disponibilidad**, Esteban **En licencia**, Fernanda **Inactiva**, el resto Disponible |
| 2 | Dueño | Asignar a Sebastián (Camarógrafo) y a Valentina (Asistente). Intentar con Daniela | Las dos primeras quedan; con Daniela **avisa** |
| 3 | Dueño | Asignar el **Kit Compacto 05** | **Error**: está incompleto |
| 4 | Dueño | Asignar el **Kit Alta Gama 03** | Queda reservado |
| 5 | Jefe técnico | **Crear un kit** con CAM-009, TRI-008, MIC-008, SWV-008 y el drone EQP-004 | Kit Disponible; los repuestos dejan de serlo |
| 6 | Dueño | Registrar un acuerdo con **Energética Rayo Azul** ($50.000, dinero) | **Advertencia de No confiable** con su historial; deja continuar |
| 7 | Dueño | Viabilidad: gastos estimados de $30.000 | Muestra el resultado esperado |
| 8 | Contador | Registrar un **ADELANTO** de $150.000 | Pasa a **Confirmado** (50%) y queda en el historial |
| 9 | Dueño | Generar la **convocatoria** y copiarla | Texto listo para WhatsApp |
| 10 | Dueño | Modificar la hora con un motivo y revisar el **historial del evento** | Cada cambio aparece con su motivo |

---

## Salida y retorno de kits, día a día

El sistema solo deja registrar la salida **el mismo día del evento** y antes de que termine. El retorno se registra **después** de la hora de término.

| Día | Qué probar |
|---|---|
| **Hoy** | Retorno del **Kit Estudio 04** (Matrimonio de ayer): marcar un equipo como **Robado** o **Perdido** → incidente por el valor de compra. Retorno del **Kit Terreno 07** (sale en la alerta de kits sin retorno). Después, el Dueño marca esos eventos como realizados. Además, la salida y el retorno del CASO A |
| **Mañana** | Concierto escolar: salida del **Kit Multicámara 02** antes de las 20:00 y retorno después de las 20:00 |
| **Pasado mañana** | Charla de seguridad minera: salida del **Kit Alta Gama 03** antes de las 19:00 y retorno después de las 19:00 |
| Cualquier día | Registrar un **incidente** manual en un equipo Operativo (por ejemplo, CAM-009). Si el equipo no está Operativo, debe rechazarlo |

## Otras pruebas rápidas

| Módulo | Prueba | Esperado |
|---|---|---|
| Equipos | Rehabilitar **MIC-006** (Dañado → Operativo) | El Kit Gimnasio 06 vuelve a Disponible |
| Equipos | **Dar de baja** CAM-006 (robada) | Sale del Kit Compacto 05 |
| Equipos | Eliminar **EQP-006** | Se elimina (no tiene uso) |
| Equipos | Eliminar **CAM-002** | Se rechaza (tiene historial) |
| Equipos | Registrar una cámara nueva | Código **CAM-011** |
| Equipos | Historial de **CAM-010** | Compra → salida → retorno dañado → incidente → baja |
| Kits | Eliminar el Kit Multicámara 02 | Se rechaza (tiene reservas) |
| Auspiciadores | Declarar **incobrable** el acuerdo Vencido de Jugos Tío Pepe | Pasa a Incobrable con su motivo |
| Auspiciadores | Registrar los $120.000 que faltan del acuerdo de Automotora Penco Motors | Parcial → Cumplido |
| Auspiciadores | Eliminar Café Puerto Sur | Se rechaza (tiene acuerdos) |
| Auspiciadores | Reporte del mes pasado | Comprometido, cumplido e incobrable por auspiciador |
| Usuarios | Desactivar al único Dueño | Se rechaza |
| Finanzas | **Cerrar el mes pasado** | Deja cerrar. Avisa la remuneración de Valentina por pagar y los acuerdos vencidos |
| Finanzas | Corregir el mes de hace 2 meses | Pide un motivo y deja auditoría |
| Panel | Entrar con cada rol | Alertas de acuerdos vencidos, eventos por marcar realizados y kits sin retorno |

## Archivos

```
seeders/
├── todo.js                    ← npm run seed:todo (limpia y carga todo, en orden)
├── limpiar.js                 ← npm run seed:limpiar
├── README.md                  ← esta guía
├── lib/
│   ├── base.js                ← fechas relativas a hoy, RUT y cálculos comunes
│   └── eventos.js             ← crearEventoPrueba(): pagos, personal, kits, salidas y retornos
│                                 (con daños, pérdidas y robos), acuerdos e historial de cambios
└── datos/
    ├── 01-usuarios.js         ← 1 Dueño, 1 Contador y 1 Jefe técnico
    ├── 02-catalogo.js         ← personal, clientes, auspiciadores, kits y equipos
    ├── 03-meses-anteriores.js ← mes cerrado y mes listo para cerrar
    └── 04-semana.js           ← esta semana, CASO A y CASO B
```
