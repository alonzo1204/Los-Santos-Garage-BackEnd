# Prompt 18 · Catálogo internacional · 19 de diciembre de 2026

El plan para lsg_development prevé 18 178 altas, 1352 coincidencias y cero conflictos. Respaldo privado verificado. Pendiente aprobación explícita del plan, importación y comprobación posterior. No hay altas persistidas en esta tarea. La regresión de 31 casos requiere ejecución interactiva en el checkout aislado. La [cobertura](../CATALOG_COVERAGE_REPORT.md) separa base, SQL y proyección. El MVP sigue en verificación local.

Cambios locales sobre c3ac0c1. Sin cambios en migraciones, permisos, .env, frontend o producción. Sin commit ni push. [Procedimiento](../GLOBAL_MOTORCYCLE_CATALOG.md).

# Prompt 17 · Backend MVP · 19 de diciembre de 2026

**4.3.7 COMPLETED para la línea base del Prompt 16.** El operador comunicó Inspect, Permissions y Tests correctos (31/31 PostgreSQL). Codex verificó el manifiesto archivado con evento clean e ID coincidente. Con 311 offline sumaron 342 casos históricos. Esta revisión tiene 340 offline y smoke de desarrollo independiente.

[Presentación](../DEMO_PRESENTATION.md) preparada en lsg_development con 101 publicaciones demo y 8 borradores. Los cuatro permisos nuevos están asignados solo a ADMIN y SUPER_ADMIN. Cambios locales sobre 3e07753, sin commit ni push. Sin cambios de migraciones, frontend, integración o producción durante el Prompt 17. Pendientes activación y validación de Storage, WhatsApp y despliegue.

---

# 4.3.7 · Final Integration & Security · 19 de diciembre de 2026

BLOCKED en autenticación interactiva del operador. Base principal y clon aislado en f3592c2, con cambios locales de esta fase sin publicar. [Procedimiento](../INTEGRATION_TEST_SETUP.md) desde Inspect. PASS_LOCAL_PREFLIGHT, 311/311 offline y 31 casos físicos preparados. Sin conexión SQL de Codex, cambios del clúster, seeders, migraciones, despliegue, commit ni push.

---

# 4.3.6 · Revisión final local · 19 de diciembre de 2026

[API pública](../FRONTEND_API_CONTRACT.md) implementada localmente con 309/309 pruebas offline. Pendiente la corrida de 30 casos PostgreSQL bajo autorización separada. Sin cambios al frontend, permisos, migraciones, dependencias ni clúster. Sin commit ni push. 4.3.7 sigue sin iniciar.

---

# 4.3.6 · Public Product API · 18 de diciembre de 2026

Implementación local del [catálogo público](../../src/modules/products/public) con [contrato Angular](../FRONTEND_API_CONTRACT.md). 303/303 offline. Pendientes validación conjunta PostgreSQL de 30 casos y consumo desde Angular. 4.3.7 requiere autorización. No se modificaron frontend, clúster, migraciones, permisos ni guards. Sin commit ni push.

---

# 4.3.5 · Product Compatibilities · 18 de diciembre de 2026

4.3.5 implementada en el repositorio principal. Seis rutas administrativas y 251/251 pruebas offline. Validación PostgreSQL pendiente para 4.3.3–4.3.5. Los 17 casos aprobados por el operador pertenecen a 4.3.2.4. Se mantienen pendientes la asignación de permisos comerciales de Listings y Firebase. 4.3.6 solo tiene [contrato propuesto](../API.md).

---

# 4.3.4 · Product Images & Attributes · 18 de diciembre de 2026

Implementación administrativa y regresión offline completas. 204/204 en nueve archivos. La validación física de 4.3.3 y 4.3.4 sigue pendiente. Se prepararon 24 casos conjuntos. No se han ampliado permisos, sincronizado el checkout ni ejecutado la suite física. Listings sigue pendiente de registro y asignación de permisos en el entorno de aplicación. [Próximas autorizaciones](PENDING_REVIEW.md). 4.3.5 no iniciada.

## Historial · No ejecutar estos procedimientos

# 4.3.3 · Product Listings · 18 de diciembre de 2026

**4.3.2.4 COMPLETED.** El operador reportó los 17 casos físicos aprobados y las tres verificaciones posteriores. [Resultados](TEST_RESULTS.md). Product Listings implementado en el backend administrativo con 155 pruebas offline aprobadas. Pendientes habilitación de permisos por el propietario y verificación física específica. No se inició 4.3.4.

## Historial · No ejecutar procedimientos previos

# Prompts 10 y 11 · 18 de diciembre de 2026 · PHASE 4.3.2.4 BLOCKED

Preparación cerrada por evidencia del operador en 9.1. Pruebas persistentes y limpieza autorizadas en el destino exclusivo. Pasaron 111 pruebas offline y controles estáticos. Falta resultado de [la ejecución interactiva](PENDING_REVIEW.md) y comparación posterior. No repetir migraciones ni permisos. Product Listings pendiente.

## Historial

# Prompt 9.1 · 18 de diciembre de 2026 · NOT READY FOR PROMPT 10

Fase 4.3.2.4 abierta. El operador informa haber ejecutado las migraciones y la inspección del Prompt 9. No se adjuntaron los resultados detallados. No repetir las migraciones ni el procedimiento anterior. Utilizar solo el [procedimiento 9.1](PENDING_REVIEW.md). Faltan evidencia de estructura, privilegios finales y autenticación del runner.

## Historial · No ejecutar estos bloques

# Prompt 9 · 18 de diciembre de 2026 · NOT READY FOR PROMPT 10

Prompt 8.3 cerrado con evidencia reportada por el operador y controles locales previos. El operador confirmó las tres condiciones de independencia de credenciales. Fase 4.3.2.4 abierta. Autorizada la migración de integración y los permisos previstos. [Ejecución interactiva pendiente](PENDING_REVIEW.md). Sin evidencia de migraciones aplicadas, permisos finales ni NOLOGIN. No iniciar pruebas persistentes ni Product Listings.

## Historial

# Prompt 8.3 · 18 de diciembre de 2026 · NOT READY FOR PROMPT 9

Fase 4.3.2.4 abierta. El operador informa haber corregido la configuración manual. Se comprobó que PostgreSQL 18.4 está activo solo en 127.0.0.1:55432 para este clúster y que el directorio corresponde al previsto. La [validación autenticada](PENDING_REVIEW.md) sigue pendiente. Sin autorización para migrar, probar persistencia ni avanzar a Product Listings.

## Historial

# 4.3.2.4 abierta · Modelo local aprobado · 17 de diciembre de 2026

Autorización 2 en curso sobre 8dad4c8. El propietario aceptó el uso de la cuenta Windows local actual sin elevar y los riesgos documentados. Docker y WSL no son requisitos. Clon independiente actualizado, preflight previo a initdb aprobado y directorio de datos vacío protegido. Falta la entrada privada del propietario en la [sección 2](../INTEGRATION_TEST_SETUP.md). Sin clúster inicializado, base ni roles creados por esta tarea. No pasar a migraciones ni Product Listings. Siguen pendientes 17 casos físicos, con 111 pruebas no persistentes aprobadas anteriormente.

## Historial

# 4.3.2.4 abierta · Evaluación Docker Compose · 17 de diciembre de 2026

En main (cdff693), Docker y WSL 2 no están operativos. Aprovisionamiento nativo aún bloqueado por aislamiento de cuenta, archivos y red. El clon independiente preparado en la sesión anterior no acredita esos controles. Sus notas locales siguen separadas. Esta evaluación actualiza solo los cuatro handoffs del repositorio principal.

Recomendamos evaluar Compose Linux con loopback compartido y sin publicación al host. Requiere verificar virtualización, aceptar el perfil regional y aprobar el cambio de procedimiento antes de aprovisionar. Sin instancia creada en esta tarea. Histórico de 111 pruebas aprobadas y 17 físicas pendientes. Product Listings sigue pendiente.

[Diseño](LATEST_IMPLEMENTATION.md) · [Evidencia](TEST_RESULTS.md) · [Decisiones](PENDING_REVIEW.md)

## Historial

# LOS SANTOS GARAGE · Autorización 2 · Preflight detenido

**Fase 4.3.2.4 abierta.** Se concedió exclusivamente la autorización 2. El checkout de `b51a641` contiene un archivo privado de entorno. Se comprobó su existencia sin abrirlo. La [guía](../INTEGRATION_TEST_SETUP.md) exige un checkout aislado sin archivos privados. La dedicación de la cuenta y el aislamiento de red tampoco están acreditados.

No se inició el aprovisionamiento ni se contactó PostgreSQL. No se crearon instancia, directorio, base, roles ni servicio. No se solicitaron contraseñas. La autorización 3 no procede aún. Ver [preflight](TEST_RESULTS.md) y [acciones pendientes](PENDING_REVIEW.md).

## Antecedente · Autorización 1 · 17 de diciembre de 2026

**4.3.2.4 — Integration & Security abierta.** Alternativa B aprobada. La autorización 1 cubrió código, configuración versionada, pruebas y documentación. Trabajo local sobre `5239cb2`, sin commit ni push. Product Listings sigue pendiente.

- Desarrollo permanece en `lsg_development` por 5432. Está prohibido usar o modificar `lsg-test`. En el diagnóstico anterior se identificaron 13 tablas incompatibles, probablemente de una aplicación de eventos. Su origen exacto se desconoce.
- Destino futuro exclusivo: `lsg_integration_test` en 127.0.0.1:55432 con PostgreSQL 18. No se creó instancia, base ni roles. No se contactó PostgreSQL en esta entrega.
- Aprobadas 111 pruebas sin PostgreSQL. Preparados 17 casos persistentes, sin ejecución. No se puede afirmar que la integración física esté validada.
- Siguiente decisión: aprobar por separado el aprovisionamiento descrito en la [guía para Windows](../INTEGRATION_TEST_SETUP.md).

[Cambios](LATEST_IMPLEMENTATION.md) · [Evidencia](TEST_RESULTS.md) · [Autorizaciones](PENDING_REVIEW.md) · [Roadmap](../ROADMAP.md) · [Reglas](../../AGENTS.md)
