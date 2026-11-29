# Set de pruebas de SixSeven: probar el sistema completo en vivo

```bash
cd server
npm run seed:todo      # borra todo y carga el set de pruebas completo
npm run seed:limpiar   # deja la base vacía (solo conserva los usuarios)
```

> ⚠️ `seed:todo` borra **todo** lo que haya en la base (también lo creado a mano) y deja **solo 3 usuarios**. Úsalo en la base de pruebas.
> Las fechas son **relativas al día en que lo corres**. Está pensado para correrlo y probar ese día y los dos siguientes.
> Esta guía usa de ejemplo el **domingo 29/11** como "hoy": mañana es el lunes 30/11 y pasado mañana el martes 01/12.

## Usuarios (contraseña `123456`)

| Correo | Rol |
|---|---|
| admin@demo.com | Dueño |
| contador@sixseven.cl | Contador |
| jefe@sixseven.cl | Jefe técnico |

## Qué deja creado

| Módulo | Contenido |
|---|---|
| Personal | 4 roles y 9 trabajadores. Daniela solo está disponible hasta mañana, Esteban tiene licencia y Fernanda está inactiva |
| Clientes | 7. La Junta de Vecinos no tiene eventos, así que se puede eliminar |
| Auspiciadores | 10: 6 **Confiables** y 4 **No confiables**, cada uno con su motivo |
| Acuerdos | 11 en los 5 estados: 2 Pendientes, 1 Parcial, 4 Cumplidos, 2 Vencidos (uno con un pago parcial) y 2 Incobrables |
| Equipos | 31, de las 5 categorías y en los 5 estados: MIC-006 **Dañado**, TRI-005 **Perdido**, CAM-005 **Robado**, CAM-008 **Dado de baja** y el resto Operativo |
| Repuestos | CAM-007, TRI-007, MIC-007 y SWV-007, que alcanzan para **crear un kit nuevo**, y EQP-002, que no tiene ningún uso |
| Kits | 6. **Disponibles:** 01 y 02. **En terreno:** 03 (salió hoy) y 04 (hace 3 días, con alerta). **Incompletos:** 05 (cámara robada y trípode perdido) y 06 (micrófono dañado) |
| Meses | El de hace 2 meses está **cerrado**. El mes pasado tiene todas sus jornadas cerradas y está **listo para cerrar**. El mes actual está abierto |
| Historial | 153 cambios: pagos, cambios de estado, personal, kits, porcentajes, cierres de jornada, cambios de hora y 2 cambios de **valor de compra** (TRI-002 y CAM-003) |

## Agenda

| Día | Hora | Evento | Estado | Para qué está |
|---|---|---|---|---|
| Sáb 21/11 | 19:00–23:00 | Gala aniversario municipal | Cerrado | El micrófono MIC-006 volvió dañado; Bruno sigue **por pagar** |
| Lun 23/11 | 09:00–13:00 | Seminario de emprendimiento | Realizado | **Cierre bloqueado**: falta el % de Valentina |
| Mar 24/11 | 10:00–13:00 | Charla de innovación | Realizado | **Lista para cerrar** la jornada |
| Mié 25/11 | 09:00–12:00 | Cicletada familiar | Realizado | **Cierre con advertencia**: rendición pendiente |
| Jue 26/11 | 09:00–13:00 | Seminario empresarial | Confirmado | El Kit Terreno 04 **no ha vuelto** (alerta) |
| Vie 27/11 | 10:00–13:00 | Torneo de pádel | Confirmado | **Listo** para marcar como realizado |
| Vie 27/11 | 19:00–22:00 | Peña folclórica | Confirmado | **Bloqueado**: tiene un kit reservado que nunca salió |
| Sáb 28/11 | 10:00–12:30 | Partido liga amateur | Confirmado | **Listo** (el kit ya volvió) |
| Sáb 28/11 | 11:00–14:00 | Exposición de arte local | Confirmado | **Bloqueado**: no tiene personal |
| Sáb 28/11 | 16:00–23:00 | Matrimonio Fuentes-Lagos | Confirmado | **Listo** (el kit volvió anoche) |
| **Hoy 29/11** | 09:00–11:00 | Misa aniversario parroquial | Confirmado | Retorno del Kit Alta Gama 03 y luego marcar como realizado |
| **Hoy** | 12:00–14:00 | Clase abierta de zumba | Confirmado | Sin kits: **listo** después de las 14:00 |
| **Hoy** | 16:00–22:00 | Bingo solidario | Pendiente de adelanto | Se puede **eliminar** |
| **Hoy** | 18:00–21:00 | **CASO A · Transmisión en vivo** | Confirmado | Flujo completo |
| Lun 30/11 | 09:00–11:00 | Reunión de directorio | Confirmado | Sin kits: listo después de las 11:00 |
| Lun 30/11 | 16:00–20:00 | Concierto escolar de fin de año | Confirmado | Salida y retorno del Kit Estándar 02 |
| **Mar 01/12** | 08:00–10:00 | Desayuno empresarial | Confirmado | Salida y retorno del Kit Alta Gama 03 |
| **Mar** | 11:00–14:00 | Charla de seguridad minera | Confirmado | Salida y retorno del Kit Móvil 01 |
| **Mar** | 15:00–18:00 | Torneo escolar de ajedrez | Confirmado | Salida y retorno del Kit Estándar 02 |
| **Mar** | 16:00–19:00 | Lanzamiento de libro | Confirmado | **Vacío**; su horario choca con el torneo de ajedrez |
| **Mar** | 18:30–23:30 | Concierto de bandas emergentes | Pendiente de adelanto | Vuelve a usar el Kit Alta Gama 03 ese mismo día |
| Mié 02/12 | 16:00–22:00 | **CASO B · Aniversario Club Los Andes** | Pendiente de adelanto | Flujo desde cero |
| Jue 03/12 | 11:00–15:00 | Feria navideña | Confirmado | **Vacío** |
| Vie 04/12 | 17:00–19:00 | Final interescolar de futsal | Confirmado | Acuerdo Pendiente (canje) |
| Sáb 05/12 | 16:00–23:00 | Matrimonio Rojas-Muñoz | Pendiente de adelanto | Acuerdo **Parcial** |
| Dom 06 y Lun 07/12 | — | — | — | **Sin eventos**: para crear nuevos |
| Mié 09/12 | 20:00–23:30 | Cena de gala de la liga | Confirmado | Vacío |

Cada evento de prueba explica en su **observación** qué probar.

---

## Marcar como realizado (Dueño)

| Evento | Qué pasa |
|---|---|
| Torneo de pádel, Partido liga amateur y Matrimonio Fuentes-Lagos | **Se marcan** sin problema |
| Clase abierta de zumba (hoy) | Se marca después de las 14:00 |
| Seminario empresarial | Bloqueado: el kit sigue en terreno. Se desbloquea al registrar el retorno del Kit Terreno 04 |
| Misa aniversario parroquial (hoy) | Bloqueado hasta registrar el retorno del Kit Alta Gama 03 |
| Peña folclórica | Bloqueado: el kit reservado nunca salió |
| Exposición de arte local | Bloqueado: no tiene personal asignado |
| CASO A (hoy) | Bloqueado hasta después de las 21:00 (*"antes de su hora de término"*) |

## Cerrar jornada (Dueño)

| Evento | Qué pasa |
|---|---|
| Charla de innovación | **Se cierra** directo, sin advertencias |
| Cicletada familiar | **Avisa** que la rendición de Carlos está pendiente y pide confirmar |
| Seminario de emprendimiento | **Bloqueado**: falta el % de Valentina. El Contador registra el saldo de $150.000 y su rendición, el Dueño define el % y se cierra |

---

## CASO A: flujo completo, hoy (evento de 18:00 a 21:00)

Ya tiene: adelanto de $120.000, Ana (camarógrafa) y Bruno (sonido), el Kit Móvil 01 reservado y un acuerdo **Pendiente** de Gimnasio Fuerza Sur por $60.000.

| # | Quién | Qué hacer | Resultado esperado |
|---|---|---|---|
| 1 | Contador | Registrar el **SALDO** de $120.000 | Saldo pendiente $0 |
| 2 | Jefe técnico | **Salida de kits**: Kit Móvil 01, responsable Ana Fuentes (antes de las 21:00) | Kit **En terreno** |
| 3 | Contador | Auspiciadores: registrar **$30.000** de Gimnasio Fuerza Sur | Acuerdo **Parcial** |
| 4 | Contador | Registrar los otros **$30.000** | **Cumplido**. Un tercer pago se rechaza |
| 5 | Jefe técnico | Después de las 21:00, **Retorno**: EQP-001 (panel LED) como **Dañado** con costo $25.000 y el resto Operativo | Incidente; kit **Incompleto** |
| 6 | Dueño | **Marcar como realizado** | Rendiciones Pendientes |
| 7 | Contador | Gasto de Bruno (movilización $8.000 con boleta) y marcar las rendiciones | Rendiciones al día |
| 8 | Dueño | Definir el % de Ana (20) y de Bruno (15) | $48.000 y $36.000 |
| 9 | Dueño | **Cerrar la jornada** | 240.000 + 60.000 − 84.000 − 8.000 − 25.000 = **$183.000** |
| 10 | Contador | Pagar las dos remuneraciones | Pagadas |
| 11 | Jefe técnico | Historial de **EQP-001** y después **Modificar equipo → Operativo** | Compra → salida → retorno dañado → incidente. El Kit Móvil 01 vuelve a Disponible |

## CASO B: desde cero (evento de 16:00 a 22:00, en 3 días)

No tiene pagos, ni personal, ni kits.

| # | Quién | Qué hacer | Resultado esperado |
|---|---|---|---|
| 1 | Dueño | Consultar el personal disponible | Daniela **Sin disponibilidad**, Esteban **En licencia** y Fernanda **Inactiva** |
| 2 | Dueño | Asignar a Sebastián (Camarógrafo) y a Valentina (Asistente). Probar también con Daniela | Las dos primeras quedan; con Daniela **avisa** |
| 3 | Dueño | Asignar el **Kit Compacto 05** | **Error**: está incompleto |
| 4 | Jefe técnico | **Crear un kit** con CAM-007, TRI-007, MIC-007 y SWV-007 | Kit Disponible; esos equipos dejan de ser repuestos |
| 5 | Dueño | Asignar ese kit nuevo o el **Kit Estándar 02** | Queda reservado |
| 6 | Dueño | Registrar un acuerdo con **Energética Rayo Azul** ($50.000) | **Advertencia de No confiable**, pero deja continuar |
| 7 | Contador | Registrar un **ADELANTO** de $150.000 | Pasa a **Confirmado** y queda en el historial |
| 8 | Dueño | Generar la **convocatoria** | Texto listo para WhatsApp |
| 9 | Dueño | Modificar la hora (con un motivo) y revisar el **historial del evento** | El cambio aparece con su motivo |

---

## Salida y retorno de kits, día a día (Jefe técnico)

La salida solo se puede registrar **el mismo día del evento** y antes de que termine. El retorno, **después** de su hora de término.

| Día | Qué probar |
|---|---|
| **Hoy** | Retorno del **Kit Alta Gama 03** (misa). Retorno del **Kit Terreno 04**, que aparece en la alerta de kits sin retorno; marcar un equipo como **Robado** o **Perdido** genera un incidente por el valor de compra. Además, la salida y el retorno del CASO A |
| **Mañana** | Concierto escolar: salida del **Kit Estándar 02** antes de las 20:00 y retorno después |
| **Pasado mañana** | 5 eventos. Desayuno con el Kit Alta Gama 03 (08:00–10:00), charla con el Kit Móvil 01 (11:00–14:00) y ajedrez con el Kit Estándar 02 (15:00–18:00). En la noche, el concierto vuelve a usar el **Kit Alta Gama 03**: su salida solo se puede registrar después del retorno del desayuno |
| Cualquier día | Registrar un **incidente** manual en un equipo Operativo (por ejemplo, CAM-007). En un equipo que no está Operativo debe rechazarlo |

## Otras pruebas rápidas

| Módulo | Prueba | Esperado |
|---|---|---|
| Equipos | Historial de **CAM-008** | Compra → salida → retorno dañado → incidente → baja, cada uno con su fecha |
| Equipos | Historial de **SWV-002** | Se dañó en octubre, se reparó y volvió a salir ayer |
| Equipos | Rehabilitar **MIC-006** (Dañado → Operativo) | El Kit Gimnasio 06 vuelve a Disponible |
| Equipos | **Dar de baja** CAM-005 (robada) | Sale del Kit Compacto 05 |
| Equipos | Eliminar **EQP-002** | Se elimina (no tiene uso) |
| Equipos | Eliminar **CAM-002** | Se rechaza (tiene historial) |
| Equipos | Registrar una cámara nueva | Código **CAM-009** |
| Kits | Eliminar el Kit Estándar 02 | Se rechaza (tiene reservas) |
| Eventos | **Eliminar** el Bingo solidario (con un motivo) | Se elimina; Daniela queda libre |
| Eventos | Eliminar la Feria navideña | Se rechaza (tiene un pago) |
| Auspiciadores | Declarar **incobrable** el acuerdo Vencido de Jugos Tío Pepe | Pasa a Incobrable |
| Auspiciadores | Registrar los $120.000 que faltan a Automotora Penco Motors | Parcial → Cumplido |
| Auspiciadores | Eliminar Café Puerto Sur | Se rechaza (tiene acuerdos) |
| Clientes | Eliminar la Junta de Vecinos | Se elimina (no tiene eventos) |
| Usuarios | Desactivar al único Dueño | Se rechaza |
| Finanzas | **Cerrar el mes pasado** | Deja cerrar; avisa una remuneración por pagar y los acuerdos vencidos |
| Finanzas | Corregir el mes de hace 2 meses | Pide un motivo y deja auditoría |
| Finanzas | Pagar la remuneración de Bruno (Gala) | Por pagar → Pagada |
| Panel | Entrar con cada rol | Alertas de acuerdos vencidos, eventos por marcar como realizados y kits sin retorno |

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
