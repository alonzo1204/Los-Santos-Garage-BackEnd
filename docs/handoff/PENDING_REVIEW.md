# Intervención local pendiente · 17 de diciembre de 2026

1. Modelo aprobado para operador y código de confianza. Otros procesos del mismo usuario pueden leer archivos de desarrollo, modificar datos o contactar 5432 y otras redes. No hay aislamiento completo. Se prohíbe usar esos destinos en integración. Detenerse ante entorno contaminado, código desconocido o residuos.
2. El propietario debe ejecutar únicamente la [sección 2](../INTEGRATION_TEST_SETUP.md) con consola privada sin elevar, tres claves distintas y sin compartirlas. Si hay fallo, detenerse y conservar el estado parcial. No repetir initdb.
3. Antes de solicitar autorización 3 revisar identidad, directorio, versión 18, escucha exclusiva 127.0.0.1:55432, UTF8, Spanish_Peru.1252, SCRAM, HBA, propietarios, privilegios, cero tablas y ausencia de lsg_disabled. Verificar los ocho archivos contra src/config/test-schema.cjs, sin ejecutar status anticipadamente. Las pruebas físicas y su limpieza requieren autorización posterior independiente.

## Historial

# Decisión pendiente · 17 de diciembre de 2026

1. Comprobar virtualización en Administrador de tareas, soporte SLAT del procesador y requisitos de [Docker Desktop](https://docs.docker.com/desktop/setup/install/windows-install/). Si se confirman, el propietario puede instalar WSL con wsl --install --no-distribution, reiniciar, actualizar con wsl --update y verificar versión y estado. Instalar Docker Desktop con backend WSL 2 y contenedores Linux. Validar docker version, docker compose version y docker info sin descargar imágenes.
2. Acordar que localhost será interno al conjunto de integración. Si se exige acceso desde Windows, reevaluar antes de implementar. Verificar ausencia de rutas al host y al exterior, sin acceso a 5432, sin privilegios de red, sin directorios privados. El operador de Docker es de confianza. Mantener cuenta dedicada y ACL hasta aprobar y demostrar controles equivalentes.
3. Spanish_Peru.1252 de Windows no es portable. Evaluar es_PE.UTF-8 generado en Debian, comprobar locale -a, UTF8, proveedor, datcollate, datctype y versiones. Probar orden, mayúsculas, ñ, acentos, Unicode compuesto/descompuesto, SKU, slug e identificadores. No asumir equivalencia ni aceptar fallback. Si la equivalencia Windows exacta es obligatoria, conservar entorno Windows aislado. [Locales de PostgreSQL](https://www.postgresql.org/docs/18/locale.html).
4. Aprobar cambios en AGENTS.md y docs/INTEGRATION_TEST_SETUP.md junto al diseño. Añadir pruebas negativas para identidad, privilegios, inventario, secretos, interrupciones y aislamiento. Validar el arranque sin confiar solo en pg_isready. No reutilizar automáticamente la aprobación nativa para recursos Docker. Separar aprovisionamiento, autorización 3 de migraciones y autorización de pruebas con limpieza.

## Historial

# Autorización 2 concedida · Intervención pendiente

El preflight se detuvo por un archivo privado presente en el checkout. **No eliminar, mover ni editar el archivo original.** El propietario debe facilitar una sesión local dedicada no elevada y la ruta de un checkout de confianza sin archivos privados, y confirmar la política de aislamiento de red respecto a 5432 y otros servidores. No enviar credenciales por chat. No se autorizaron cambios de cuentas ni del firewall.

Repetir el preflight completo en ese contexto, incluida la revisión del commit, directorio y permisos exclusivos, puerto, configuración regional y ausencia de secretos heredados. Presentar resultados antes de continuar. Los bloques de la [sección 2](../INTEGRATION_TEST_SETUP.md) son para después de superar el preflight. Si no se dispone de entrada interactiva segura, el propietario deberá introducir las tres contraseñas independientes en la consola local con los prompts de initdb y psql, y confirmar la ejecución sin revelar valores.

Antes de solicitar la autorización 3, verificar en solo lectura la identidad del clúster nuevo, directorio, escucha, versión, esquema, propietario, roles, privilegios efectivos, HBA, UTF8, configuración regional, cero tablas y ausencia de la base de reserva. Comprobar separación de 5432 sin intervenir allí. No conceder permisos de tablas ni ejecutar migraciones en esta etapa.

## Plan anterior · 17 de diciembre de 2026

**Autorización 1 implementada.** Las instrucciones operativas vigentes están en [INTEGRATION_TEST_SETUP.md](../INTEGRATION_TEST_SETUP.md). No usar los comandos del handoff histórico de `5239cb2`. Cambiaron la variable privada de integración, los scripts de CLI, los permisos y el destino autorizado.

## Autorizaciones separadas

1. **Autorización 2, infraestructura.** Crear solo la instancia PostgreSQL 18 en 127.0.0.1:55432, su directorio dedicado, reglas HBA, `lsg_integration_test` y los roles `lsg_it_admin`, `lsg_it_migrator` y `lsg_it_runner`. Confirmar cuenta de Windows, puerto libre, configuración regional, aislamiento de red y secretos independientes. No crear `lsg_disabled`.
2. **Autorización 3, esquema.** Solo tras verificar la nueva instancia, revisar y aplicar las ocho migraciones mediante los scripts protegidos. Sin seeders. Comprobar propietarios, permisos de tabla y columna, índices y FK. Deshabilitar login del migrador al finalizar. No resolver rechazos otorgando privilegios generales.
3. **Autorización 4, ejecución.** Aprobar altas, modificaciones, eliminaciones y eventos sintéticos, confirmaciones y rollbacks de [la suite](../../tests/integration/products.postgres.test.ts), más limpieza selectiva. Registrar resultados por caso y comprobar ausencia de residuos.

## Riesgos para el revisor

- Los controles locales no impiden que una persona ejecute otro programa, cambie el checkout o reutilice manualmente secretos. Exigir aislamiento de proceso, HBA y red. Los scripts no necesitan credenciales de desarrollo.
- Las barreras, la independencia de PID y XID, la propagación de errores y el rollback posterior al INSERT de auditoría requieren verificación física. Confirmar que no se promociona otro identificador automáticamente tras eliminar el principal.
- Un cierre abrupto puede dejar filas y un manifiesto incompleto. No eliminar el manifiesto ni limpiar automáticamente. Seguir la [recuperación](../INTEGRATION_TEST_SETUP.md) y exigir aprobación para cualquier reparación selectiva. No relajar la política de tablas vacías.
- El inventario es específico de las ocho migraciones actuales. Una migración futura requiere revisar manifiesto, controles y permisos antes de habilitarla. No cerrar 4.3.2.4 ni arrancar 4.3.3 hasta contar con evidencia.

[Estado](CURRENT_STATUS.md) · [Resultados](TEST_RESULTS.md)
