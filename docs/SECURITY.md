# Seguridad y trazabilidad

[Contrato de acceso por ruta](API.md) · [Reglas obligatorias](../AGENTS.md) · [Plan de corrección](ROADMAP.md)

## Controles implementados

[Express](../src/app.ts) desactiva `X-Powered-By`, instala Helmet y restringe CORS a los orígenes configurados cuando hay cabecera Origin. Admite solicitudes sin Origin. CORS no sustituye a la autorización. El límite general es 300 solicitudes por 15 minutos bajo el prefijo API. Los parsers de JSON y formularios tienen límite de 1 MB.

1. [Autenticación](../src/modules/auth/auth.service.ts) compara contraseñas con bcrypt y utiliza un hash alternativo si falta el usuario. Al iniciar sesión vuelve a comprobar el usuario bajo bloqueo y crea la sesión dentro de una transacción.
2. [Tokens](../src/modules/auth/utils/token.util.ts) firma y verifica accesos HS256 con emisor, audiencia y expiración. Zod verifica `sub`, `sid`, `type` y `exp`. El acceso dura por defecto 900 segundos. La renovación usa 48 bytes aleatorios, guarda un hash SHA-256 y expira por defecto en siete días.
3. [El controlador](../src/modules/auth/auth.controller.ts) limita la cookie HttpOnly a la ruta de autenticación. La renovación bloquea la sesión, sustituye el hash y conserva la fecha de expiración. Logout revoca la sesión encontrada. El cambio de contraseña revoca las sesiones del usuario.
4. [El middleware Bearer](../src/middlewares/auth.middleware.ts) verifica que sesión y usuario coincidan, que la sesión siga vigente y que usuario y rol estén activos. Carga permisos del rol desde la base. [requirePermissions](../src/middlewares/permission.middleware.ts) exige todos los permisos solicitados.
5. [CSRF](../src/middlewares/csrf.middleware.ts) rechaza peticiones marcadas como cross-site, orígenes presentes fuera de la lista y ausencia del encabezado de cliente esperado. [Las rutas](../src/modules/auth/auth.routes.ts) comparten un limitador de 10 solicitudes por 15 minutos para login y cambio de contraseña. Renovación admite 30 por minuto.

## Roles y permisos

La [lista tipada](../src/shared/constants/permissions.ts) define códigos. Los seeders de [permisos](../seeders/20261126155657-default-permissions.js) y [asignaciones](../seeders/20261126155905-default-role-permissions.js) establecen la configuración inicial. Las asignaciones persistidas determinan el acceso efectivo. Un código registrado no demuestra que exista un endpoint.

| Rol inicial | Política del seeder | Productos y categorías observados en la auditoría |
|---|---|---|
| SUPER_ADMIN | Todos los permisos disponibles al sembrar | Lectura, creación, actualización y eliminación de productos. Lectura y gestión de categorías |
| ADMIN | Excluye prefijos `users.` y `roles.` | Los mismos seis permisos de este dominio |
| SALES | Lista explícita de ventas | `products.read` y `categories.read` |
| INVENTORY | Lista explícita de inventario | `products.read` y `categories.read` |

[Los guards de productos](../src/modules/products/product.admin.routes.ts) usan `products.*` para los cuatro submódulos. En particular, conceder solo `categories.manage` no habilita la modificación de categorías. Conceder `products.update` sí permite editarlas. En motocicletas se distinguen `motorcycles.read` y `motorcycles.manage`.

## Auditoría y confidencialidad

[AuditService](../src/modules/audit/audit.service.ts) admite actor, acción, entidad, ID, metadata, IP y agente de usuario. Sin transacción conserva el registro de mejor esfuerzo para autenticación y motocicletas. En catálogo e identificadores recibe la transacción de negocio. Un fallo interrumpe la operación con `AUDIT_WRITE_FAILED`. Marcas y categorías siguen pendientes.\n\nEl [catálogo](../src/modules/products/catalog/product.service.ts) registra `PRODUCT_CREATED`, `PRODUCT_UPDATED`, `PRODUCT_ACTIVATED` y `PRODUCT_DEACTIVATED`. Repetir el estado actual no genera otra transición. Se registran nombres de campos editados, no sus valores. Los [identificadores](../src/modules/products/identifiers/product-identifier.service.ts) registran `PRODUCT_IDENTIFIER_CREATED`, `PRODUCT_IDENTIFIER_UPDATED` y `PRODUCT_IDENTIFIER_DELETED`, con producto, tipo, condición de principal y, al sustituir uno, el ID desplazado.

[Pino](../src/config/logger.ts) redacta cabeceras seleccionadas y determinados campos sensibles. Evitar volcar solicitudes, errores SQL con parámetros o modelos completos. No publicar `internalNotes`. La futura respuesta pública de productos debe seleccionar campos permitidos explícitamente. No guardar valores de credenciales, cookies o tokens en ejemplos, pruebas registradas, commits ni bitácoras. Mantener intactas las restricciones de [base de datos](DATABASE.md).

## Seguimiento de la auditoría

Los identificadores LSG remiten al informe del 17 de diciembre de 2026. Las medidas de la última columna son propuestas.

| Referencia | Evidencia o riesgo | Verificación requerida |
|---|---|---|
| LSG-001, 004, 006, 007 | PATCH general rechaza estado. Activar exige `products.update`, desactivar exige `products.delete` por ambas rutas. Se protegen padres activos y se usan transacciones | Confirmar carreras con PostgreSQL real |
| LSG-002, 008 | Auditoría transaccional de catálogo e identificadores probada con persistencia simulada | Comprobar rollback real y cubrir marcas y categorías |
| LSG-003 | Categorías usa permisos de producto | Probar roles con solo permisos de categoría y con solo permisos de producto antes y después de separar guards |
| LSG-005 | [Pruebas de seguridad](../tests/product.security.test.ts) con JWT, roles simulados y rutas reales | Ampliar pruebas persistentes y jerarquía |
| LSG-009, 015 | Respuesta 413 verificada con Supertest. El fallo de auditoría transaccional no expone el error original | Revisar sanitización de otros errores anidados |
| LSG-013 | [Configuración](../src/config/env.ts) permite cookie sin Secure y no obliga a combinar SameSite=None con Secure | Validar configuración de producción y combinaciones de cookie. El despliegue real no fue evaluado |

La rotación de renovación sustituye el hash actual. No se comprobó detección histórica de reutilización. Tampoco se ha certificado la ausencia de vulnerabilidades de dependencias ni se realizaron pruebas de penetración.
