# API HTTP del backend

[Contexto](PROJECT_CONTEXT.md) · [Seguridad](SECURITY.md) · [Router principal](../src/routes/index.ts)

Las rutas siguientes son relativas a `API_PREFIX`, cuyo valor predeterminado es `/api/v1`. La excepción es `GET /`, bienvenida pública fuera del prefijo. Los parámetros `:id`, `:productId` e `:identifierId` representan UUID. Se documentan los routers existentes, sin afirmar que cada operación haya pasado pruebas de integración.

## Salud y autenticación

| Método | Ruta | Requisito y resultado |
|---|---|---|
| GET | `/health` | Público. Estado del proceso |
| GET | `/health/ready` | Público. Comprueba PostgreSQL, devuelve 200 o 503 |
| POST | `/auth/login` | Protección CSRF, campos `email` y `password`. Devuelve acceso y establece cookie de renovación |
| POST | `/auth/refresh` | Protección CSRF y cookie vigente. Rota la cookie y renueva el acceso |
| POST | `/auth/logout` | Protección CSRF. Revoca la sesión si se encuentra y limpia la cookie |
| GET | `/auth/me` | Bearer. Perfil con rol y permisos |
| PATCH | `/auth/change-password` | Bearer y protección CSRF. Campos `currentPassword`, `newPassword` y `confirmPassword`. Revoca sesiones |

Las operaciones con protección CSRF exigen `X-LSG-Client: admin` y validan el origen cuando está presente. Las rutas Bearer usan la cabecera `Authorization`. Login y renovación devuelven `accessToken`, `expiresIn`, `tokenType` y `user` dentro de `data`. La cookie es HttpOnly. Secure es obligatorio en producción y con SameSite=None. Las respuestas de autenticación usan `Cache-Control: no-store`.

Fuentes: [salud](../src/modules/health/health.routes.ts), [rutas de autenticación](../src/modules/auth/auth.routes.ts), [controlador](../src/modules/auth/auth.controller.ts) y [esquemas](../src/modules/auth/auth.schema.ts).

## Motocicletas

Sustituir `{recurso}` por `brands`, `segments`, `models`, `generations` o `variants`. Cada fila se aplica a los cinco recursos.

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/public/motorcycles/{recurso}` | Público, lista activa |
| GET | `/public/motorcycles/{recurso}/:id` | Público, detalle activo |
| GET | `/admin/motorcycles/{recurso}` | `motorcycles.read` |
| GET | `/admin/motorcycles/{recurso}/:id` | `motorcycles.read` |
| POST | `/admin/motorcycles/{recurso}` | `motorcycles.manage` |
| PATCH | `/admin/motorcycles/{recurso}/:id` | `motorcycles.manage` |
| DELETE | `/admin/motorcycles/{recurso}/:id` | `motorcycles.manage`, desactivación lógica |

Las altas incluyen `name`. Los modelos requieren `brandId` y admiten `segmentId`. Las generaciones requieren `modelId` y `yearFrom`. Las variantes requieren `generationId` y `yearFrom`. El año final es opcional. El esquema compartido admite `search`, `isActive`, `brandId`, `segmentId`, `modelId`, `generationId`, `year`, `minCc`, `maxCc`, `market` y `featured`. Su aplicación depende del recurso. El filtro público de activos prevalece.

Fuentes: [router público](../src/modules/motorcycles/motorcycle.public.routes.ts), [router administrativo](../src/modules/motorcycles/motorcycle.admin.routes.ts) y [validación](../src/modules/motorcycles/shared/motorcycle.schema.ts).

## Productos administrativos

Base relativa `/admin/products`. Todas las operaciones exigen Bearer. En las tres primeras filas, `{colección}` significa la propia base para productos o `/brands` para marcas. Los permisos de categorías son independientes. Los clientes con roles personalizados deben revisar las asignaciones antes de desplegar.

| Método | Sufijo de la base | Permiso vigente | Operación |
|---|---|---|---|
| GET | `{colección}` o `{colección}/:id` | `products.read` | Lista o detalle |
| POST | `{colección}` | `products.create` | Alta |
| PATCH | `{colección}/:id` | `products.update` | Edición parcial |
| PATCH | `/brands/:id/status` | `products.update` | `isActive` booleano. Desactivar con productos activos devuelve 409 |
| PATCH | `/:id/status` | `products.update` para activar o reactivar, `products.delete` para desactivar | Solo `isActive` booleano. Al activar se comprueba la marca si existe y la categoría |
| GET | `/categories`, `/categories/:id` o `/categories/tree` | `categories.read` | Lista, detalle o árbol sin paginación que incluye inactivas |
| POST | `/categories` | `categories.manage` | Alta |
| PATCH | `/categories/:id` o `/categories/:id/status` | `categories.manage` | Edición o cambio de estado. Desactivar con productos o hijos activos devuelve 409 |
| DELETE | `/:id` | `products.delete` | Desactiva el producto |
| GET | `/:productId/identifiers` | `products.read` | Lista de códigos del producto |
| GET | `/:productId/identifiers/:identifierId` | `products.read` | Detalle bajo el producto indicado |
| POST | `/:productId/identifiers` | `products.create` | Crea un código |
| PATCH | `/:productId/identifiers/:identifierId` | `products.update` | Edición parcial |
| DELETE | `/:productId/identifiers/:identifierId` | `products.delete` | Elimina físicamente el código y responde 200 |

No se montan rutas públicas de productos, listings, imágenes, atributos ni compatibilidades. El PATCH general de producto rechaza `isActive` con 400 incluso si se combina con otros campos. POST conserva la opción de estado inicial bajo `products.create`. Véase [seguridad](SECURITY.md).

### Cuerpos y filtros

| Recurso | Alta y edición | Consulta adicional |
|---|---|---|
| [Marcas](../src/modules/products/brands/product-brand.schema.ts) | `name` obligatorio al crear. Admite `countryCode` de dos letras, `logoUrl`, `websiteUrl`, `description` e `isActive` | Filtros comunes |
| [Categorías](../src/modules/products/categories/category.schema.ts) | `name` obligatorio al crear. `parentId` nulo para raíz, `description`, `imageUrl`, `sortOrder` e `isActive` | `parentId` como UUID o `root` |
| [Productos](../src/modules/products/catalog/product.schema.ts) | `categoryId`, `sku` y `name` obligatorios al crear. Admite marca opcional, clasificación, descripción, notas internas, dimensiones decimales como texto y estado | `brandId`, `categoryId`, `productType`, `compatibilityType`, `condition` y `unitOfMeasure` |
| [Identificadores](../src/modules/products/identifiers/product-identifier.schema.ts) | `identifierType` y `value` obligatorios al crear. `manufacturer` e `isPrimary` opcionales | `identifierType` e `isPrimary`, sin `isActive` |

Los PATCH generales de productos y subrecursos requieren al menos un campo admitido. Los tipos de identificador son `OEM`, `MPN`, `EAN`, `UPC`, `BARCODE` y `ALTERNATIVE`. Consultar las [enumeraciones](../src/modules/products/shared/product.constants.ts) para los demás campos.

### Listas y respuestas

- Las listas paginadas parten de `page=1` y `limit=20`, con límite máximo 100. Página máxima de productos 10 000 y de motocicletas 100 000.
- Marcas, categorías y productos admiten `search`, `isActive` y `sortBy`. Los booleanos en consulta usan `true` o `false` como texto. Marcas y categorías ordenan por `name_asc`, `name_desc`, `newest` u `oldest`. Productos añade `sku_asc`, `sku_desc` y `updated`. Identificadores admite `newest`, `oldest`, `value_asc`, `value_desc` y `type_asc`.
- En los catálogos, las altas devuelven 201 y las demás operaciones exitosas 200. Las listas paginadas incluyen `success`, `data` y `pagination`. En productos la paginación informa `page`, `limit`, `total`, `totalPages`, `hasNextPage` y `hasPreviousPage`.
- Los errores normalizados incluyen `success: false`, `message` y `code`. Zod agrega `errors` con `field` y `message`. Casos habituales: 400 validación, 401 sesión, 403 permisos u origen, 404 recurso, 409 conflicto, 429 límite y 500 error interno. El exceso de tamaño devuelve 413. Un conflicto de serialización o interbloqueo devuelve 409. El fallo de auditoría transaccional devuelve 500 con `AUDIT_WRITE_FAILED`.

Fuentes: [montaje](../src/modules/products/product.routes.ts), [permisos](../src/modules/products/product.admin.routes.ts), [paginación](../src/modules/products/shared/product-service.utils.ts) y [errores](../src/middlewares/error.middleware.ts).
