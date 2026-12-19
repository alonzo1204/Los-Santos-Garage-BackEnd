# Seguridad y trazabilidad

[Contrato de acceso por ruta](API.md) · [Reglas obligatorias](../AGENTS.md) · [Plan de corrección](ROADMAP.md)

## Controles implementados

[Express](../src/app.ts) desactiva `X-Powered-By`, instala Helmet y restringe CORS a los orígenes configurados cuando hay cabecera Origin. Admite solicitudes sin Origin. CORS no sustituye a la autorización. El límite general es 300 solicitudes por 15 minutos bajo el prefijo API. Los parsers de JSON y formularios tienen límite de 1 MB.

1. [Autenticación](../src/modules/auth/auth.service.ts) compara contraseñas con bcrypt y utiliza un hash alternativo si falta el usuario. Al iniciar sesión vuelve a comprobar el usuario bajo bloqueo y crea la sesión dentro de una transacción.
2. [Tokens](../src/modules/auth/utils/token.util.ts) firma y verifica accesos HS256 con emisor, audiencia y expiración. Zod verifica `sub`, `sid`, `type` y `exp`. El acceso dura por defecto 900 segundos. La renovación usa 48 bytes aleatorios, guarda un hash SHA-256 y expira por defecto en siete días.
3. [El controlador](../src/modules/auth/auth.controller.ts) limita la cookie HttpOnly a la ruta de autenticación. La renovación bloquea la sesión, sustituye el hash y conserva la fecha de expiración. Logout revoca la sesión encontrada. El cambio de contraseña revoca las sesiones del usuario.
4. [El middleware Bearer](../src/middlewares/auth.middleware.ts) verifica que sesión y usuario coincidan, que la sesión siga vigente y que usuario y rol estén activos. Carga permisos del rol desde la base. [requirePermissions](../src/middlewares/permission.middleware.ts) exige todos los permisos solicitados.
5. [CSRF](../src/middlewares/csrf.middleware.ts) rechaza peticiones marcadas como cross-site, orígenes presentes fuera de la lista y ausencia del encabezado de cliente esperado. [Las rutas](../src/modules/auth/auth.routes.ts) comparten un limitador de 10 solicitudes por 15 minutos para login y cambio de contraseña. Renovación admite 30 por minuto.

## Aislamiento de PostgreSQL

El [control común](../src/config/test-target.cjs) rechaza la aplicación como destino de pruebas, impide conexiones de integración por 5432 y compara identidad, esquema y privilegios reales con la política aprobada. La [CLI protegida](../src/config/db-command.cjs) restringe argumentos y comprueba archivos. Usar solo los scripts de [aprovisionamiento](INTEGRATION_TEST_SETUP.md). Estas garantías presuponen un checkout confiable y una cuenta aislada. La aplicación no controla herramientas externas ni puede detectar que una persona haya copiado manualmente una contraseña entre entornos. Aplicar también separación de secretos, HBA y red.

## Roles y permisos

La [lista tipada](../src/shared/constants/permissions.ts) define códigos. Los seeders de [permisos](../seeders/20261126155657-default-permissions.js) y [asignaciones](../seeders/20261126155905-default-role-permissions.js) establecen la configuración inicial. Las asignaciones persistidas determinan el acceso efectivo. Un código registrado no demuestra que exista un endpoint.

| Rol inicial | Política del seeder | Productos y categorías observados en la auditoría |
|---|---|---|
| SUPER_ADMIN | Todos los permisos disponibles al sembrar | Lectura, creación, actualización y eliminación de productos. Lectura y gestión de categorías |
| ADMIN | Excluye prefijos `users.` y `roles.` | Los mismos seis permisos de este dominio |
| SALES | Lista explícita de ventas | `products.read` y `categories.read` |
| INVENTORY | Lista explícita de inventario | `products.read` y `categories.read` |

[Los guards](../src/modules/products/product.admin.routes.ts) separan `categories.read` para lista, árbol y detalle de `categories.manage` para alta, edición y estado. Ninguno implica el otro. Marcas, catálogo e identificadores conservan `products.*`. Los permisos comerciales se detallan abajo. [La configuración](../src/config/env.ts) rechaza cookies sin Secure en producción o con SameSite=None. Desarrollo local con Lax sigue permitido. La ejecución persistente requiere [aislamiento verificado](DATABASE.md).

## Auditoría y confidencialidad

[AuditService](../src/modules/audit/audit.service.ts) admite actor, acción, entidad, ID, metadata, IP y agente de usuario. Sin transacción conserva el registro de mejor esfuerzo para autenticación y motocicletas. En los cuatro submódulos de productos recibe la transacción de negocio. Un fallo interrumpe la operación con `AUDIT_WRITE_FAILED`.

[El auxiliar de auditoría](../src/modules/products/shared/product-audit.ts) usa las entidades `PRODUCT_BRAND` y `CATEGORY` y las acciones con sufijos `CREATED`, `UPDATED`, `ACTIVATED` y `DEACTIVATED`. Registra actor, entidad, ID, IP, agente de usuario, estado y nombres de campos. Una transición combinada con edición genera un solo evento. Repetir únicamente el estado vigente no genera otro.

El [catálogo](../src/modules/products/catalog/product.service.ts) registra `PRODUCT_CREATED`, `PRODUCT_UPDATED`, `PRODUCT_ACTIVATED` y `PRODUCT_DEACTIVATED`. Repetir el estado actual no genera otra transición. Se registran nombres de campos editados, no sus valores. Los [identificadores](../src/modules/products/identifiers/product-identifier.service.ts) registran `PRODUCT_IDENTIFIER_CREATED`, `PRODUCT_IDENTIFIER_UPDATED` y `PRODUCT_IDENTIFIER_DELETED`, con producto, tipo, condición de principal y, al sustituir uno, el ID desplazado.

[Pino](../src/config/logger.ts) redacta cabeceras seleccionadas y determinados campos sensibles. Evitar volcar solicitudes, errores SQL con parámetros o modelos completos. No publicar `internalNotes`. La respuesta pública de productos selecciona campos permitidos explícitamente. No guardar valores de credenciales, cookies o tokens en ejemplos, pruebas registradas, commits ni bitácoras. Mantener intactas las restricciones de [base de datos](DATABASE.md).

## Seguimiento de la auditoría

Los identificadores LSG remiten al informe del 17 de diciembre de 2026. Las medidas de la última columna son propuestas.

| Referencia | Evidencia o riesgo | Verificación requerida |
|---|---|---|
| LSG-001, 004, 006, 007 | PATCH general rechaza estado. Activar exige `products.update`, desactivar exige `products.delete` por ambas rutas. Se protegen padres activos y se usan transacciones | Confirmar carreras con PostgreSQL real |
| LSG-002, 008 | Auditoría transaccional de los cuatro submódulos probada con persistencia simulada | Comprobar rollback físico |
| LSG-003 | Permisos de categorías separados y pruebas parciales aprobadas | Validar asignaciones de roles personalizados antes del despliegue |
| LSG-005 | [Pruebas de seguridad](../tests/product.security.test.ts) con JWT, roles simulados y rutas reales | Ampliar pruebas persistentes y jerarquía |
| LSG-009, 015 | Respuesta 413 verificada con Supertest. El fallo de auditoría transaccional no expone el error original | Revisar sanitización de otros errores anidados |
| LSG-013 | Combinaciones de Secure, SameSite y entorno probadas en [configuración](../tests/config.security.test.ts) | No se evaluó el despliegue real |

La rotación de renovación sustituye el hash actual. No se comprobó detección histórica de reutilización. Tampoco se ha certificado la ausencia de vulnerabilidades de dependencias ni se realizaron pruebas de penetración.

## Publicaciones comerciales · 4.3.3

El [router](../src/modules/products/listings/product-listing.routes.ts) autentica cada solicitud. Se conserva listings.read. El [seeder nuevo](../seeders/20261218120000-listing-permissions.js) prepara listings.create, listings.update, listings.publish y listings.archive. Requiere ejecución autorizada y asignación explícita a roles. No reejecutar seeders históricos para asignar permisos. listings.manage y products.* no conceden acceso implícito. Los permisos de edición permiten cambiar precio y disponibilidad de publicaciones vigentes, no su estado.

Las escrituras usan SERIALIZABLE. El producto se bloquea antes del listing y se verifican marca y categoría bajo lectura compartida al publicar. La desactivación técnica consulta el listing publicado bajo el mismo bloqueo de producto. Los conflictos requieren releer el estado antes de reintentar. La auditoría comparte transacción, registra actor, acción, identificadores y nombres de campos, sin copiar textos comerciales ni credenciales. Una edición combinada registra un evento, con prioridad para precio y luego disponibilidad. El contrato público de 4.3.6 filtra PUBLISHED y producto, categoría y marca opcional activos en la consulta.

## Imágenes y atributos · 4.3.4

Son datos del catálogo técnico y reutilizan products.read/create/update/delete. Los permisos comerciales no conceden estos accesos. Crear directamente una principal requiere también actualización. Desactivar exige borrado y la edición general no permite alterar el estado. El padre se bloquea primero con FOR UPDATE, luego el recurso se busca por las dos claves. READ COMMITTED permite observar al escritor previo tras esperar el bloqueo. La restricción parcial de la principal y la clave compuesta de atributo permanecen como última garantía en PostgreSQL.

La auditoría de ambos recursos comparte la transacción y registra claves, campos y cambios de estado, incluido el ID desplazado. No copia URL, rutas ni valores JSON. Un cambio redundante no genera evento. Las referencias a Firebase no otorgan derechos sobre objetos. No se cargan secretos ni se contacta almacenamiento. La API pública futura deberá filtrar isActive=true en imágenes e isPublic=true en atributos y excluir storagePath. Las rutas actuales son administrativas. La suite física conjunta exige [aprobación de permisos específica](INTEGRATION_TEST_SETUP.md).

## 4.3.5 · Compatibilidades

[Permisos por operación](API.md). Verificar requiere conjuntamente products.update y motorcycles.manage. El servicio limita la búsqueda al producto, serializa escritores con FOR UPDATE sobre producto y luego fila en READ COMMITTED. Para validar toma FOR SHARE desde variante hasta generación, modelo, marca y segmento opcional. La auditoría PRODUCT_COMPATIBILITY registra CREATED, UPDATED, ACTIVATED, DEACTIVATED, VERIFICATION_CHANGED o DELETED en la misma transacción, sin copiar notas ni fuentes. Un fallo revierte la escritura. La unicidad exacta reside en PostgreSQL. El control de solapamientos depende de que los escritores respeten el bloqueo del producto.

La [ampliación propuesta](INTEGRATION_TEST_SETUP.md) permite al runner modificar updated_at en cinco tablas de motos para los bloqueos. Limitarla al clúster sintético exclusivo. No conceder DDL ni delegación.

Firebase Storage sigue pendiente. El esquema actual admite alt=media y rechaza parámetros de descarga con token. Validar URLs reales y evitar guardar enlaces con secretos. Diseñar subida Angular mediada por backend que compruebe JWT LSG, permiso y pertenencia del producto antes de autorizar objeto, tamaño y tipo. No usar JWT LSG directamente como credencial Firebase. Restringir también reemplazo y eliminación, impedir escritura pública y excluir storagePath de respuestas públicas.

## Catálogo anónimo · 4.3.6

Solo GET de consulta. Se aplica la lista CORS existente y el límite compartido de 300 solicitudes por IP cada 15 minutos. Sin cookies requeridas. [Consultas](../src/modules/products/public/public-product.service.ts) con valores enlazados y órdenes de lista cerrada. strpos interpreta los comodines como texto. SKU es público para cotización. OEM y MPN sirven para coincidencia exacta normalizada sin devolver sus valores. Nombre técnico solo para búsqueda. La presencia de coincidencias permite inferir referencias, revisar esta política antes de publicar.

[DTO](../src/modules/products/public/public-product.dto.ts) excluye campos privados y filtra URLs de imágenes. Solo publicar contenido revisado en textos comerciales y valores JSON de atributos públicos. Renderizar sin HTML sin sanear. Verificar el origen Angular, el número de contacto autorizado, el proxy para límites por IP y la autorización de Storage antes del despliegue. No se habilitó escritura pública.

## 4.3.7 · Revisión local del 19 de diciembre de 2026

**Bloqueantes de cierre.** Falta demostrar con el operador la matriz efectiva, los 31 casos y la limpieza del [procedimiento](INTEGRATION_TEST_SETUP.md). El [guard](../src/config/test-target.cjs) ahora exige 18.4 exacto. Cualquier actualización requiere revisar primero la versión permitida. No habilitar el migrador ni compartir credenciales de administración. La cuenta Windows de confianza no impide por sí misma otros accesos.

**Controles revisados en código.** [Autenticación](../src/middlewares/auth.middleware.ts) verifica JWT, sesión y usuario activo. [Permisos](../src/middlewares/permission.middleware.ts) exige todos los códigos. Los [listings](../src/modules/products/listings/product-listing.routes.ts) diferencian editar, publicar y archivar. Se conservan transacciones de auditoría, bloqueos y pruebas de carreras y rollback. La ejecución concurrente real está pendiente. [Express](../src/app.ts) mantiene CORS por origen, límite compartido de 300 solicitudes por 15 minutos y cuerpos de 1 MB. La [consulta pública](../src/modules/products/public/public-product.service.ts) enlaza valores, fija las expresiones de orden y limita páginas. El DTO excluye rutas de almacenamiento y notas privadas. Se corrigió la inclusión de universales con selección inexistente, inactiva o fuera de rango.

**Registros.** [Pino](../src/config/logger.ts) redacta Authorization, cookies y campos configurados. El manejador de errores antes enviaba el objeto completo, que puede contener parámetros y SQL del driver. Ahora registra categoría del fallo, id de solicitud, método y ruta. La regresión comprueba respuesta y argumentos del logger. No introducir secretos en rutas o consultas. Pendiente revisar trazas de proxy y transportes de producción, coste de consultas y límites distribuidos si se escala.

### Registro comercial separado · no autorizado

El [seeder específico](../seeders/20261218120000-listing-permissions.js) registra listings.create, listings.update, listings.publish y listings.archive dentro de una transacción con ON CONFLICT(code) DO NOTHING. No asigna roles y down rechaza la reversión indiscriminada. Los roles se identificaron en [definiciones históricas](../seeders/20261125161314-default-roles.js) y [asignaciones iniciales](../seeders/20261126155905-default-role-permissions.js), sin consultar desarrollo. No presuponer que estén presentes en una base concreta.

1. Solicitar autorización independiente para inspeccionar el destino comercial. Revisar roles activos, códigos, módulo, vínculos y responsables. Confirmar listings.read y que los códigos preexistentes pertenecen a listings. Detenerse si hay discrepancias.
2. Tras autorizar registro, usar únicamente el método up del archivo citado con el QueryInterface del destino comercial verificado, en una herramienta revisada y acotada a ese archivo. El CLI protegido actual no admite db:seed --seed. No saltar la validación ni usar db:seed:all. Verificar que existen exactamente los cuatro códigos y que no cambiaron asignaciones.
3. Tras aprobar la matriz nominal, asignar en otra transacción con claves de rol y permiso verificadas. Propuesta mínima: ADMIN responsable de catálogo con lectura y los cuatro códigos, SALES solo lectura salvo autorización de creación y edición, INVENTORY solo lectura, SUPER_ADMIN solo por política explícita de emergencia. No inferir permisos desde listings.manage. Verificar diferencias exactas antes de confirmar y probar 403 con perfiles sin permiso. No aplicar en el clúster sintético.
4. Antes de producción resolver Storage privado y URLs de descarga, autorización de subida y borrado, CORS y proxy, contacto de WhatsApp, variables y secretos de Railway, integración Angular y smoke tests.
