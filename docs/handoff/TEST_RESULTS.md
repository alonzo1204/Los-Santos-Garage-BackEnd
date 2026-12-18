# Resultados de autorización 1 · 17 de diciembre de 2026

[Estado](CURRENT_STATUS.md) · [Implementación](LATEST_IMPLEMENTATION.md) · [Revisión](PENDING_REVIEW.md)

| Comando | Evidencia |
|---|---|
| `npm run typecheck` | Salida 0 |
| `npm run typecheck:tests` | Salida 0, incluye pruebas persistentes y configuraciones |
| `npm run build` | Salida 0. Se verificó la presencia de test-target.cjs y test-schema.cjs compilados |
| `npm run lint` | Salida 0 |
| `npm test` | 111 aprobadas en siete archivos sin PostgreSQL. Uso de HTTP local de Supertest |
| `git diff --check` | Sin errores en cambios rastreados. Advertencias de normalización de finales de línea Windows |
| `npm run test:postgres` | No ejecutado. 17 casos preparados |
| CLI, instancia, roles, migraciones, seeders | No ejecutados |

El perfil normal excluye tests/integration, deshabilita la lectura de archivos de entorno y aborta en beforeConnect. Se verificó mediante un doble que la adquisición de socket no llega al conector. La identidad posterior a la conexión y el catálogo se probaron con respuestas simuladas. Se corrigieron durante la implementación el acceso al nombre estático del modelo, los tipos del evento de auditoría y la configuración de ESLint para CommonJS.

Se contrastaron los ocho nombres del manifiesto con los archivos de [migraciones](../../migrations). La revisión de los comandos de la [guía](../INTEGRATION_TEST_SETUP.md) es estática. No prueba permisos efectivos, compatibilidad de la instancia, eficacia física de las barreras ni reversión real.

El diagnóstico READ ONLY anterior se conserva en el historial Git de este archivo en `5239cb2`. No se repitieron aquellas consultas. La base preexistente queda excluida.
