# Resultados de verificación · 4.3.2.4

**17 de diciembre de 2026 · Última ejecución de desarrollo.** Resultados del [historial](../DEVELOPMENT_LOG.md). La creación de este traspaso fue documental y no repitió las pruebas del backend.

| Comando ejecutado | Resultado final |
|---|---|
| `npm.cmd run typecheck` | Aprobado. [tsconfig.json](../../tsconfig.json) excluye tests |
| `npm.cmd run build` | Aprobado |
| `npm.cmd test` | 49 de 49 pruebas aprobadas en 6 archivos |
| `npm.cmd run lint` | Falló con 10 errores preexistentes en [sequelize.cjs](../../src/config/sequelize.cjs) por CommonJS y variables globales de Node |
| `git diff --check` | Sin errores en el diff de archivos rastreados. No cubre los archivos nuevos sin seguimiento |

La comprobación TypeScript independiente de la nueva suite también pasó. Comando ejecutado en PowerShell:

```powershell
node_modules\.bin\tsc.cmd --noEmit --target ES2022 --module Node16 --strict --esModuleInterop --skipLibCheck tests/product.security.test.ts src/shared/types/express.d.ts
```

## Evidencia automatizada

| Suite | Aprobadas |
|---|---:|
| [Autenticación](../../tests/auth.test.ts) | 6 |
| [Salud](../../tests/health.test.ts) | 2 |
| [Rutas de motocicletas](../../tests/motorcycle.routes.test.ts) | 5 |
| [Validación de motocicletas](../../tests/motorcycle.schema.test.ts) | 9 |
| [Utilidades de autenticación](../../tests/token.test.ts) | 4 |
| [Seguridad de productos](../../tests/product.security.test.ts) | 23 |

En la primera ejecución de desarrollo pasaron 44 de 47. Tres comprobaciones de auditoría fallaron por la inicialización del usuario simulado. Tras corregirla pasaron 47 de 47. Se añadieron dos casos para permisos de lectura y recursos inválidos o inexistentes. El total final fue 49 de 49.

Supertest utilizó Express, verificación JWT, middleware de permisos, Zod y servicios reales. Las sesiones, los permisos persistidos y el acceso a modelos se simularon con PostgreSQL aislado. Se comprobaron respuestas HTTP, normalización, pertenencia, selección del principal, registro de eventos e invocación de rollback. Los errores de unicidad y concurrencia se simularon.

## Comprobación separada de PostgreSQL

Consultas SELECT sobre `pg_indexes` y `pg_constraint` en desarrollo local, dentro de una transacción READ ONLY finalizada con ROLLBACK. Se confirmaron los índices únicos de SKU, SKU en mayúsculas y slug, la combinación producto/tipo/valor normalizado y el índice parcial de principal por producto y tipo. Las tres FK revisadas estaban validadas. El borrado de marca y categoría usa RESTRICT y el de producto aplica CASCADE a identificadores.

No hubo escrituras persistentes ni migraciones. Faltan pruebas con conexiones concurrentes y confirmación del rollback físico. Véase [revisión pendiente](PENDING_REVIEW.md).
