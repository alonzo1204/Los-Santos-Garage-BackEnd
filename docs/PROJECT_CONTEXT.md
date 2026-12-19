# Los Santos Garage · Contexto del backend

## Prompt 18 · 19 de diciembre de 2026

El plan para lsg_development prevé 18 178 altas, 1352 coincidencias y cero conflictos. Respaldo privado verificado. Pendiente aprobación explícita del plan, importación y comprobación posterior. No hay altas persistidas en esta tarea. La regresión de 31 casos requiere ejecución interactiva en el checkout aislado. Pasaron 343 pruebas offline, ambos typechecks, lint, build y smoke de lectura de la base inicial. Ver [catálogo internacional](GLOBAL_MOTORCYCLE_CATALOG.md), [cobertura](CATALOG_COVERAGE_REPORT.md) y [condiciones de salida](BACKEND_RELEASE_CHECKLIST.md). La sección siguiente conserva la línea base histórica.

**Fase 4.3.7 cerrada para la línea base del Prompt 16.** La [demo local](DEMO_PRESENTATION.md) tiene 101 publicaciones de ejemplo y 8 borradores. El [contrato administrativo](ADMIN_FRONTEND_API_CONTRACT.md) complementa la [tienda](FRONTEND_API_CONTRACT.md). Storage remoto y despliegue permanecen pendientes. [Hoja de ruta](ROADMAP.md).

## Alcance del MVP

Los Santos Garage atiende un taller multimarca y la venta de repuestos para motocicletas. El MVP previsto incluye catálogo público, detalle de productos, servicios de taller, reprogramación de ECU, contacto comercial por WhatsApp y panel privado. No requiere registro de clientes ni pasarela de pagos. Inventario, compras, proveedores, órdenes de trabajo y ERP pertenecen a etapas posteriores.

Este repositorio contiene el backend. Los [montajes de Express](../src/routes/index.ts) confirman salud, autenticación, motocicletas públicas y administrativas, y productos públicos y administrativos. El alcance de negocio por sí solo no demuestra que existan endpoints para los demás servicios. Angular Standalone y el posible uso de Firebase Storage figuran en [AGENTS.md](../AGENTS.md) como contexto del proyecto.

## Guía de lectura y mantenimiento

| Pregunta | Documento que se actualiza al cambiar la respuesta |
|---|---|
| ¿Dónde vive cada responsabilidad? | [Arquitectura y convenciones](ARCHITECTURE.md) |
| ¿Qué está disponible y qué falta aprobar? | [Fases y criterios de salida](ROADMAP.md) |
| ¿Qué guarda cada modelo y qué protege PostgreSQL? | [Base de datos](DATABASE.md) |
| ¿Qué puede invocar un cliente? | [Contrato HTTP y permisos por operación](API.md) |
| ¿Cómo se protege una operación y qué riesgos siguen abiertos? | [Seguridad](SECURITY.md) |
| ¿Qué se verificó, cuándo y con qué límites? | [Historial de desarrollo](DEVELOPMENT_LOG.md) |

Al cambiar el comportamiento, actualizar el documento correspondiente en la misma entrega y añadir evidencia al historial. Conservar los resultados históricos con fecha. Si el código y una regla prevista difieren, documentar ambos hasta verificar la corrección. Los routers, esquemas, servicios y migraciones son la referencia del comportamiento implementado.

## Entorno de trabajo

- Revisar [package.json](../package.json), [package-lock.json](../package-lock.json) y [tsconfig.json](../tsconfig.json). La auditoría usó Node.js 24.19.0. Es una versión observada, no un mínimo declarado.
- En un entorno nuevo, `npm ci` instala las dependencias fijadas. Revisar la configuración con [env.ts](../src/config/env.ts) y la plantilla `.env.example` sin copiar valores privados a la documentación. Modificar `.env` requiere autorización explícita.
- `npm run dev` inicia el servidor con recarga. `npm run build` compila a `dist/` y `npm start` ejecuta `dist/server.js`. El servidor intenta autenticar la conexión a PostgreSQL al arrancar.
- `npm run typecheck` comprueba código, `npm run typecheck:tests` comprueba suites y configuraciones, `npm run lint` revisa src y `npm test` ejecuta solo Vitest sin PostgreSQL. Consultar la [guía de integración](INTEGRATION_TEST_SETUP.md) para las operaciones persistentes autorizadas. Nunca usar lsg-test.
- Mantener el código, los identificadores, los comentarios técnicos y los mensajes de commit en inglés. Informar en español. No hacer commit ni push sin autorización.
