# Estado actual · Diagnóstico PostgreSQL

**17 de diciembre de 2026 · Commit inspeccionado `c5b32f3` · 4.3.2.4 — Integration & Security abierta**

**No usar `lsg-test` para migraciones ni pruebas.** Es una base existente en el clúster local 5432, propiedad de `lsg_app`. Contiene 13 tablas de `postgres` con estadísticas positivas, relaciones de eventos, sorteos y suscripciones y cero coincidencias exactas con las 19 tablas de LSG. No apareció `lsg_test`. Los nombres sugieren otra aplicación. La procedencia y finalidad exactas siguen sin confirmar.

La base `lsg_development` presenta las 19 tablas y los dos historiales previstos. Comparte con `lsg-test` el rol propietario. Ninguna de las dos es un destino aceptable para la suite persistente.

**Propuesta B, pendiente de aprobación:** reservar `lsg_integration_test` en un segundo clúster PostgreSQL local, limitado a 127.0.0.1:55432, con roles independientes. La configuración de `c5b32f3` todavía admite como destino de prueba `lsg-test` en 5432. El control de tablas desconocidas de Vitest no protege por sí solo la CLI de migraciones. No ejecutar ninguno de esos flujos en el estado actual.

- [Diagnóstico, permisos y contraste de esquemas](TEST_RESULTS.md)
- [Implementación vigente y revisión de pruebas](LATEST_IMPLEMENTATION.md)
- [Alternativas, autorizaciones y comandos propuestos](PENDING_REVIEW.md)
- [Reglas](../../AGENTS.md) · [Base de datos](../DATABASE.md) · [Roadmap](../ROADMAP.md)

Esta entrega solo modifica los cuatro documentos de handoff en el árbol local. No se modificaron código, configuración, bases ni datos. Sin commit ni push. Product Listings continúa pendiente.
