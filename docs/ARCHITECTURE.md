# Arquitectura del backend

[Contexto](PROJECT_CONTEXT.md) · [Datos](DATABASE.md) · [HTTP](API.md) · [Seguridad](SECURITY.md)

## Arranque y recorrido de una solicitud

El backend es un monolito modular en Node.js y TypeScript con Express 5, Sequelize 6 y PostgreSQL. TypeScript compila en modo estricto para ES2022 con resolución Node16 y paquete CommonJS.

1. [env.ts](../src/config/env.ts) carga y valida las variables con Zod. [database.ts](../src/config/database.ts) construye la instancia compartida de Sequelize.
2. [server.ts](../src/server.ts) llama a `initializeModels`, valida explícitamente los ocho modelos de productos y comprueba la conexión con `sequelize.authenticate()`. El registro de modelos no aplica migraciones.
3. [app.ts](../src/app.ts) configura Helmet, Pino HTTP, CORS, límite global bajo el prefijo API, parsers JSON y de formularios, y cookies. Monta las rutas antes de los manejadores de 404 y errores.
4. [routes/index.ts](../src/routes/index.ts) separa accesos públicos y administrativos. Las rutas protegidas verifican sesión y permisos antes de delegar al controlador.
5. El controlador interpreta parámetros, cuerpo y consulta con los esquemas del recurso. El servicio resuelve reglas de negocio y persistencia. [error.middleware.ts](../src/middlewares/error.middleware.ts) traduce excepciones a HTTP.

**Pruebas.** Importar `app` permite usar Supertest sin arrancar el servidor. El perfil normal bloquea las conexiones antes de abrir el socket y genera configuración efímera. El [perfil PostgreSQL](../vitest.postgres.config.mts) usa exclusivamente variables de proceso, inicializa modelos y valida cada conexión. El [gestor de fixtures](../tests/integration/fixtures.ts) reserva una transacción observadora READ COMMITTED y un bloqueo consultivo. Las solicitudes usan otras sesiones, identificadas por PID y XID. Véase [integración](INTEGRATION_TEST_SETUP.md).

## Mapa de responsabilidades

| Ubicación | Función |
|---|---|
| [config](../src/config) | Entorno, conexión, logger y configuración CommonJS de Sequelize CLI |
| [database/models](../src/database/models) | Modelos compartidos, asociaciones y auxiliares de definición |
| [middlewares](../src/middlewares) | Autenticación, permisos, protección CSRF y errores |
| [modules/auth](../src/modules/auth) y [audit](../src/modules/audit) | Sesiones y registro de eventos |
| [modules/health](../src/modules/health) | Estado del proceso y disponibilidad de PostgreSQL |
| [modules/motorcycles](../src/modules/motorcycles) | Routers público y privado sobre cinco recursos configurables |
| [modules/products](../src/modules/products) | Catálogo administrativo y [lectura pública](../src/modules/products/public) separada |
| [shared](../src/shared) | Permisos, AppError, tipos de Express y utilidades transversales |
| [scripts](../src/scripts) | Utilidad administrativa de creación de usuario |
| [migrations](../migrations) y [seeders](../seeders) | Evolución del esquema y carga inicial versionada |
| [tests](../tests) | Vitest y Supertest, fuera del alcance del tsconfig principal |

## Decisiones de diseño observables

### Motocicletas

[motorcycle.config.ts](../src/modules/motorcycles/shared/motorcycle.config.ts) vincula cada recurso con su modelo, validación y entidad de auditoría. Los routers generan operaciones a partir de esa configuración. El [servicio común](../src/modules/motorcycles/shared/motorcycle.service.ts) construye asociaciones y filtros según el recurso. En consultas públicas exige registros activos y filtra ancestros requeridos. El segmento se incluye como asociación opcional. La ausencia de un segmento activo no excluye por sí sola al modelo.

### Productos

[product.admin.routes.ts](../src/modules/products/product.admin.routes.ts) proporciona los controles de acceso. [product.routes.ts](../src/modules/products/product.routes.ts) monta marcas, categorías e identificadores antes del catálogo raíz. El router anidado usa `mergeParams` para conservar `productId`. Mantener las rutas específicas antes de las parametrizadas, incluido `/tree` antes de `/:id`.

El producto representa identidad técnica. Los códigos externos son registros dependientes. La publicación, precios, multimedia, atributos y aplicaciones por variante tienen estructuras separadas. El inventario queda reservado a un dominio futuro. Tener una tabla o un esquema Zod no implica disponer de un servicio HTTP.

### Consistencia y convenciones

- Mantener controladores delgados, inferir los tipos con `z.infer` y reutilizar esquemas. El código actual reparte utilidades de paginación y validación entre [product-service.utils.ts](../src/modules/products/shared/product-service.utils.ts) y [product-query.schema.ts](../src/modules/products/shared/product-query.schema.ts). Revisar consumidores antes de consolidarlas.
- Las categorías usan aislamiento serializable en creación y actualización. Los identificadores bloquean la fila del producto. El catálogo usa transacciones serializables, bloqueo de actualización del producto existente y bloqueos compartidos de las referencias validadas. La auditoría de productos e identificadores comparte la transacción de escritura. Véanse los [riesgos](SECURITY.md).
- [ProductServiceError](../src/modules/products/shared/product-service.error.ts) extiende [AppError](../src/shared/errors/app-error.ts). Sus constructores usan distinto orden para código y mensaje. Conservar los códigos HTTP y de negocio al cambiar servicios.
- Hay dos funciones de slug. [generateSlug](../src/shared/utils/slug.util.ts) normaliza texto y `generateProductSlug` también rechaza resultados vacíos. El catálogo genera el slug al crear y no lo recalcula automáticamente al editar nombre o SKU.

### Lecturas de productos para Angular

El router público valida consultas con Zod. El servicio usa sequelize.query con parámetros y CTE PostgreSQL para compartir visibilidad, comprobar jerarquía y obtener total y página en una sentencia. Solo se proyectan las colecciones del detalle o de los productos paginados. El DTO aplica una segunda selección de campos. [Contrato](FRONTEND_API_CONTRACT.md).

## Procesos adicionales del MVP

- [Importación](CATALOG_DATA_IMPORT.md) mediante proceso Node independiente con pg, Zod y transacciones cerradas a desarrollo. Los manifiestos no viven en el código fuente.
- [Medios](FIREBASE_STORAGE_SETUP.md) con sharp y cliente Google Cloud Storage bajo identidad del servidor. El catálogo conserva referencias estables. Las mutaciones SQL están auditadas y la gestión de objetos sin referencias se revisa por separado.
- [Operaciones](PRODUCTION_DEPLOYMENT.md) y [contrato de administración](ADMIN_FRONTEND_API_CONTRACT.md).
