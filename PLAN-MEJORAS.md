# Solar Monitor: plan de mejoras

## Reglas de trabajo

- La PC actual mantiene backend y PostgreSQL en produccion.
- No reiniciar backend ni tunel ni cambiar Vercel durante el uso actual.
- Desarrollar y verificar en la copia separada; publicar en una ventana acordada.
- Una tanda por vez. Revisar solo archivos pertinentes y ejecutar pruebas acordes.
- Sin commits ni push por ahora. No copiar secretos, .env, logs ni bases al repositorio.
- Mantener roles, aislamiento por usuario, endpoints y unidades actuales.
- DEVICE_KEY aparece solo al crear el dispositivo; nunca recuperarla ni volver a mostrarla.

## Tanda 0: proteger produccion (completada)

- Reglas AGENTS.md leidas.
- Carpeta activa: C:\Users\Electricidad\Desktop\proyecto-solar-monitor.
- Remoto activo anterior: https://github.com/ruilovaalex/proyecto-solar-monitor.
- Se detectaron 17 archivos modificados y 3 sin seguimiento, preservados en su carpeta.
- Nuevo remoto consultado: https://github.com/solarmonitoruwu-max/Solar-monitor.git.
- El nuevo remoto no anuncio referencias: no tiene una rama publicada de partida.
- Copia separada creada desde el historial local versionado, sin enlaces duros.
- Carpeta de trabajo: C:\Users\Electricidad\Desktop\Solar-monitor-desarrollo.
- Origin de esta copia configurado al nuevo repositorio.
- Rama local creada: mejora/tanda-0. Todavia no publicada.
- No se ejecutaron reinicios, despliegues ni cambios de servicios.

En Tanda 0 la copia contenia solo la base versionada. Tanda 1 integro los
17 archivos con diferencias de contenido, preservando la carpeta activa.
Ver TANDA-1.md para los cambios, limites y preparacion del preview.

## Tanda 1: consolidar el proyecto y errores claros

- Revisar y trasladar los cambios pendientes de produccion a desarrollo sin secretos.
- Verificar diferencias y acordar la base que se publicara al nuevo repositorio.
- Revisar opciones gratuitas con permiso de uso comercial, limites y URL disponible.
- Preparar preview separado antes de cambiar el alojamiento actual.
- API caida, red sin conexion y sesion vencida: mensajes claros con accion de recuperacion.
- Evitar jerga tecnica y detalles internos; conservar diagnostico util para mantenimiento.
- Reintentar consultas solo cuando corresponda, sin duplicar envios de datos.

Referencia UX propuesta: NN/g, errores claros y accionables.
https://www.nngroup.com/articles/error-message-guidelines/

## Tanda 2 / Dia 2: dispositivos mas profesionales

- Separar Conectar panel solar y Conectar meteorologia.
- Descarga de codigo base visible con opciones ESP32 y Raspberry Pi.
- Explicar BACKEND_URL, DEVICE_ID y DEVICE_KEY sin cambiar su seguridad.
- Usar la URL publica vigente en las descargas.
- Estados conectado, atencion y sin conexion con explicacion comprensible.
- Confirmacion de eliminacion integrada al estilo de la app.
- Comprobar que la ruta de eliminacion funciona antes de anunciarla disponible.

## Tanda 3: continuidad del servidor

- Revisar arranque y recuperacion de PostgreSQL, backend y tunel por separado.
- Evitar reinicios periodicos de procesos sanos.
- Revisar respaldos, retencion y restauracion en una base de prueba.
- Definir recuperacion tras apagones y perdida de Internet.
- Evaluar una URL estable: Quick Tunnel puede cambiar al recrearse.
- Automatizar una actualizacion de URL no actualiza por si sola los ESP32 ya grabados.

## Tanda 4: conexion IoT y ayuda

- Validar instrucciones y ejemplos contra los endpoints existentes.
- Mantener codigo base sin simulaciones ni envios automaticos desde la web.
- Guiar registro, guardado de clave, conexion y comprobacion de lecturas.
- Documentar errores de red y respuestas 400, 401/403 y 404.
- Mantener HTTP y Modbus como fuentes independientes; no intervenir el PLC en esta tanda.

## Tanda 5 / Dia 5: dashboard mas comercial

- Tarjetas claras y coherentes con las unidades actuales.
- Estados vacios utiles con enlaces a Dispositivos y Ayuda.
- Ultima lectura visible y datos desactualizados identificables.
- Alertas comprensibles y mejor legibilidad en celular.

## Tanda 6 / Dia 6: reportes PDF

- Revisar primero los filtros y la exportacion existentes.
- Selector de fecha y PDF del dia seleccionado, respetando la zona horaria.
- Conservar la granularidad actual y verificar que no falten datos por paginacion.
- Encabezado profesional, usuario, dispositivo y periodo.
- Resumen de generacion, consumo y balance con unidades correctas.
- Preferir cambio frontend si la API existente permite consultar ese periodo completo.
- Si falta soporte backend, documentarlo y programar ese despliegue por separado.

## Tanda 7: seguridad y limites

- Verificar aislamiento entre cuentas y permisos del administrador.
- Revisar limites de solicitudes, validacion y proteccion de claves.
- Corregir hallazgos concretos con pruebas dirigidas.

## Tanda 8: operacion y entrega

- Manual breve de actualizacion desde Git y recuperacion de servicios.
- Checklist de login, dispositivos, ingesta, dashboard y PDF antes de publicar.
- Definir rollback de cada despliegue y verificar respaldos recuperables.
- Registrar limites del servicio gratuito y de la PC como servidor.

## Criterio para cerrar cada tanda

Registrar archivos cambiados, verificaciones y pendientes. No dar por aprobadas
funciones que no se probaron. No avanzar automaticamente a la siguiente tanda.

## Estado actual

Tanda 1 terminada en desarrollo. Ver TANDA-1.md para resultados y limites.
La siguiente tanda requiere autorizacion explicita.
