# Autorización 2 · Sin cambios de infraestructura

En `b51a641` se inspeccionaron los requisitos y el host de Windows. La presencia de un archivo privado en el checkout impidió continuar. Solo se actualizaron los cuatro archivos de este directorio. No se modificaron código, configuración, archivos privados, políticas de Windows, instancias ni datos. No se ejecutaron initdb, pg_ctl ni psql con acciones distintas de mostrar la versión.

Los resultados de la inspección están en [TEST_RESULTS.md](TEST_RESULTS.md). La última implementación de código sigue siendo la siguiente.

## Autorización 1 · Cambios sobre 5239cb2

**17 de diciembre de 2026** · [Estado](CURRENT_STATUS.md) · [Resultados](TEST_RESULTS.md)

## Configuración y controles

- [test-target.cjs](../../src/config/test-target.cjs) concentra identidad, host, puerto, roles, habilitación y controles antes y después de conectar. [test-schema.cjs](../../src/config/test-schema.cjs) compara inventario, historial, propietarios, permisos, cinco índices únicos, FK y restricciones críticas. No certifica equivalencia completa del DDL.
- [env.ts](../../src/config/env.ts) y [database.ts](../../src/config/database.ts) conservan el flujo normal de desarrollo. Los perfiles de pruebas omiten dotenv. [Plantilla](../../.env.example) actualizada. La contraseña de integración se recibe en una variable de proceso independiente.
- [Scripts](../../package.json), [validador CLI](../../src/config/db-command.cjs), [configuración CLI](../../src/config/sequelize.cjs) y [.sequelizerc](../../.sequelizerc) separan el migrador, validan argumentos y rechazan sustituciones de destino. [ESLint](../../eslint.config.mjs) reconoce __dirname en CommonJS.
- [Vitest normal](../../vitest.config.mts) usa valores efímeros, puerto inhabilitado y bloqueo de conexión. [Vitest PostgreSQL](../../vitest.postgres.config.mts) exige el rol runner. [Regresiones](../../tests/config.security.test.ts) comprueban combinaciones válidas e inválidas sin servidor.

## Integración preparada

[fixtures.ts](../../tests/integration/fixtures.ts) reserva una sesión observadora, bloqueo consultivo y UUID de corrida. El manifiesto de claves y marcas de creación se excluye mediante [.gitignore](../../.gitignore). La limpieza usa una transacción y compara la identidad de las filas antes de borrar por clave. Residuos, claves ajenas o manifiesto activo impiden proseguir. No se reutilizan permisos preexistentes.

[products.postgres.test.ts](../../tests/integration/products.postgres.test.ts) comprueba unicidad directa y por HTTP, errores de FK, promociones simultáneas y carreras entre estados. Los hooks sincronizan lecturas bloqueantes y exigen PID y XID distintos. Se esperan ambas solicitudes con allSettled. Se inyectan fallos después de crear el registro de auditoría y se relee desde el observador. Se incluyen altas, ediciones, activaciones, desactivaciones y cambio de padre. No se cambiaron servicios de negocio ni migraciones.

## Documentación

[AGENTS](../../AGENTS.md), [contexto](../PROJECT_CONTEXT.md), [arquitectura](../ARCHITECTURE.md), [base de datos](../DATABASE.md), [seguridad](../SECURITY.md), [roadmap](../ROADMAP.md), [historial](../DEVELOPMENT_LOG.md), [guía de Windows](../INTEGRATION_TEST_SETUP.md) y los cuatro documentos de handoff.
