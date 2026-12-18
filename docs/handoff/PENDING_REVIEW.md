# Revisión pendiente · 17 de diciembre de 2026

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
