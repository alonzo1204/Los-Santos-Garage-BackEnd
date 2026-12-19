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

El acceso público de productos se documenta en 4.3.6. El PATCH general de producto rechaza `isActive` con 400 incluso si se combina con otros campos. POST conserva la opción de estado inicial bajo `products.create`. Véase [seguridad](SECURITY.md).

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

## Product Listings · API administrativa 4.3.3

[Importar colección Postman con ocho solicitudes y respuestas de ejemplo](postman/Product-Listings.postman_collection.json). Definir `baseUrl` con el prefijo incluido (por defecto `http://127.0.0.1:3000/api/v1`), `productId` de un producto activo sin listing y `accessToken` como secreto local de entorno. El POST captura `listingId`. Ejecutar en orden solo en un entorno autorizado para escrituras. Los ejemplos son ilustrativos y no ejecutan limpieza. No compartir valores de autenticación.

| Método y ruta desde /api/v1/admin/products | Permiso | Resultado |
|---|---|---|
| GET /listings | listings.read | 200, lista paginada con resumen del producto |
| GET /listings/:id | listings.read | 200, detalle comercial |
| POST /listings | listings.create | 201, DRAFT |
| PATCH /listings/:id | listings.update | 200, edición parcial |
| PATCH /listings/:id/status | listings.publish para PUBLISH y UNPUBLISH, listings.archive para ARCHIVE y RESTORE | 200, estado resultante |

**Crear.** Enviar JSON. Solo productId (UUID) y title (1–250) son obligatorios. Moneda PEN por defecto o USD. Importes DECIMAL(12,2) como cadenas positivas con hasta diez enteros y dos decimales, respuesta con dos decimales o null. Se permite un borrador sin precios. salePrice requiere regularPrice y debe ser menor. Si priceOnRequest es true ambos deben ser null. Para cambiar a ese modo enviar ambos null en el mismo PATCH si estaban informados.

```json
{"productId":"{{productId}}","title":"Filtro de aceite","regularPrice":"45.00","salePrice":"39.90","currency":"PEN","availability":"IN_STOCK"}
```

**Consultar.** GET `/listings?page=1&limit=20&search=Filtro&status=DRAFT&currency=PEN&isFeatured=false&sortBy=title_asc`. Se admiten productId, status, availability, currency e isFeatured (true o false). search busca literalmente en título, SKU y nombre técnico. Página 1–10000, límite 1–100, valores iniciales 1 y 20. Orden newest predeterminado, oldest, updated, title_asc, title_desc o sort_order, con desempate por id. GET `/listings/{{listingId}}` no requiere cuerpo.

**Editar.** PATCH `/listings/{{listingId}}` admite título, shortDescription (1000), description (20000), currency, regularPrice, salePrice, priceOnRequest, availability, isFeatured, sortOrder entero no negativo, seoTitle (200) y seoDescription (320). Campos de texto opcionales anulables. El parche no puede estar vacío ni modificar productId, status o publishedAt. Los archivados requieren restauración. Disponibilidad manual IN_STOCK, LOW_STOCK, OUT_OF_STOCK, ON_REQUEST (inicial) o PREORDER. No implica cantidades ni determina priceOnRequest.

```json
{"regularPrice":"49.90","salePrice":null,"availability":"LOW_STOCK","isFeatured":true}
```

**Cambiar estado.** PATCH `/listings/{{listingId}}/status` con `{"action":"PUBLISH"}`. Acciones explícitas para distinguir restauración de despublicación. No hay DELETE.

| Acción | Origen | Destino | publishedAt |
|---|---|---|---|
| PUBLISH | DRAFT | PUBLISHED | Fecha UTC de esta publicación, asignada por el servidor |
| UNPUBLISH | PUBLISHED | DRAFT | null |
| ARCHIVE | DRAFT o PUBLISHED | ARCHIVED | null |
| RESTORE | ARCHIVED | DRAFT | null |

Repetir el destino actual devuelve 200 sin otra auditoría ni cambio de fecha. Un archivado nunca se publica directamente. La publicación y edición publicada requieren producto y categoría activos, marca activa si existe, título, moneda, disponibilidad y precio regular o cotización. No requieren imágenes ni compatibilidades. Desactivar un producto publicado devuelve 409 PRODUCT_LISTING_PUBLISHED.

**Respuestas abreviadas.** La colección incluye los cuerpos completos. GET de lista devuelve `{"success":true,"data":[],"pagination":{"page":1,"limit":20,"total":0,"totalPages":0,"hasNextPage":false,"hasPreviousPage":false}}`. POST, GET detalle y ambos PATCH devuelven `{"success":true,"data":{...}}` con el listing. Los errores devuelven success false, message y code. Se usan 400 para validación, 401/403 para acceso, 404 para ausencia, 409 para duplicados, transiciones inválidas, padres inactivos, falta de precio al publicar o conflictos concurrentes, y 500 AUDIT_WRITE_FAILED con reversión.

## 4.3.4 · Imágenes y atributos administrativos

[Importar colección Postman](postman/Product-Images-Attributes.postman_collection.json). Usar un producto de prueba sin imágenes ni atributos en un entorno autorizado. Configurar baseUrl con prefijo (por defecto http://127.0.0.1:3000/api/v1), productId y accessToken en entorno privado. La colección captura imageId y attributeId en cada alta. Sus 11 ejemplos incluyen la reactivación y eliminan los registros de ejemplo al final. No modifican archivos remotos.

Rutas relativas a `/api/v1/admin/products/:productId`. Autenticación Bearer. productId, imageId y attributeId son UUID. No enviar claves de pertenencia en el cuerpo. Los GET aceptan únicamente page (1–10000) y limit (1–100), predeterminados 1 y 20. Orden ascendente por sortOrder, createdAt e id. Los administradores con lectura ven también imágenes inactivas y atributos privados.

| Método | Ruta | Permiso | Cuerpo |
|---|---|---|---|
| GET | /images | products.read | Sin cuerpo |
| POST | /images | products.create y además products.update si es principal | URL y metadatos |
| PATCH | /images/:imageId | products.update | Subconjunto de url, storagePath, altText, sortOrder |
| PATCH | /images/:imageId/primary | products.update | `{"isPrimary":true}` o false para quitar |
| PATCH | /images/:imageId/status | products.update al activar, products.delete al desactivar | `{"isActive":false}` o true |
| DELETE | /images/:imageId | products.delete | Sin cuerpo |
| GET | /attributes | products.read | Sin cuerpo |
| POST | /attributes | products.create | attributeKey, label, value y opcionales |
| PATCH | /attributes/:attributeId | products.update | Uno o más campos de atributo |
| DELETE | /attributes/:attributeId | products.delete | Sin cuerpo |

### Imagen

```json
{"url":"https://example.invalid/products/filter.jpg","storagePath":"products/filter/front.jpg","altText":"Vista frontal","sortOrder":1,"isPrimary":true}
```

URL HTTPS obligatoria de hasta 2048 caracteres sin credenciales, fragmentos ni parámetros salvo alt=media. Para Firebase Storage se admite una URL pública HTTPS con objeto codificado y el nombre relativo del objeto por separado. storagePath admite null o hasta 1024 caracteres ASCII, segmentos separados por / que comienzan con letra, dígito, guion o guion bajo y permiten puntos interiores. No usar rutas absolutas, escapes ni URLs firmadas. altText admite null y hasta 250 caracteres. Inicialmente activa y no principal salvo indicación expresa. sortOrder es entero entre 0 y 2147483647 para ambos recursos.

Solo una principal activa por producto. Elegir otra desplaza la anterior en la misma transacción. Desactivar o eliminar una principal deja el producto sin principal. Reactivar no la restaura. El backend no comprueba existencia ni propiedad remota, no descarga URLs ni borra objetos. Cambiar de objeto requiere que el cliente mantenga coherentes url y storagePath.

### Atributo

```json
{"attributeKey":"Chain Pitch","label":"Paso de cadena","value":525,"sortOrder":1,"isPublic":false}
```

La clave se recorta y normaliza a minúsculas con espacios, guiones y guiones bajos consecutivos reducidos a un guion bajo. El resultado debe empezar por letra ASCII y seguir snake_case alfanumérico (máximo 100). Así Chain Pitch y chain-pitch representan chain_pitch. label es obligatorio (1–150). unit es opcional y anulable (30). value es JSONB no nulo, texto de hasta 5000, número finito, booleano, arreglo u objeto. Se admiten hasta cuatro niveles de contenedores y 100 elementos por arreglo. isPublic es true por defecto. Ejemplo de PATCH para diámetro: `{"value":41,"unit":"mm","isPublic":true}`.

POST responde 201. GET, PATCH y DELETE responden 200 con success y data. Listas añaden pagination. DELETE devuelve id y productId y elimina solo el registro asociado. Errores 400 de validación, 401/403 de acceso, 404 de producto o recurso ajeno, 409 por inactividad de la principal solicitada, duplicado o concurrencia, 500 ante fallo de auditoría con rollback.

## 4.3.5 · Compatibilidades administrativas

Base `/api/v1/admin/products/:productId/compatibilities` con JWT administrativo. [Postman](postman/Product-Compatibilities.postman_collection.json) usa accessToken local, productId y variantId de prueba. El ejemplo requiere una variante activa válida en 2020 y un producto SPECIFIC activo. Detenerse al primer error. La última solicitud borra la fila.

| Método y sufijo | Permiso | Contrato |
|---|---|---|
| GET raíz | products.read | Incluye históricos y devuelve success, data y pagination |
| POST raíz | products.create | 201 con data. Ejemplo `{"variantId":"<uuid>","yearFrom":2020,"yearTo":null}` |
| PATCH /:compatibilityId | products.update | Uno o más de yearFrom, yearTo, fitmentType, sourceReference y notes |
| PATCH /:compatibilityId/status | products.update para activar, products.delete para desactivar | Solo isActive booleano |
| PATCH /:compatibilityId/verification | products.update y motorcycles.manage | verificationStatus obligatorio, sourceReference opcional |
| DELETE /:compatibilityId | products.delete | Borrado físico explícito. data contiene productId e id |

GET admite page 1–10000 y limit 1–100 (por defecto 1 y 20), variantId UUID, fitmentType, verificationStatus e isActive=true o false. Orden ascendente por variantId, yearFrom e id. Sequelize incluye variant → generation → motorcycleModel → brand y segment opcional sin consultas por fila. Las mutaciones salvo POST responden 200 con success y data. Errores 400 de entrada o años, 401 de autenticación, 403 de permisos, 404 por producto, variante o pertenencia y 409 por duplicado o conflicto de estado.

[Modelo](../src/database/models/product-compatibility.model.ts) y [migración](../migrations/20261127121444-create-product-management.js) existentes. id, productId y variantId son UUID. Producto con borrado en cascada y variante restringida. yearFrom y yearTo son SMALLINT, fitmentType y verificationStatus VARCHAR(30), sourceReference y notes texto nullable (límites API 2000 y 5000), isActive booleano y verifiedAt nullable, createdAt y updatedAt fechas.

- Alta PENDING con verifiedAt nulo, DIRECT e isActive true por defecto. Se admite REQUIRES_MODIFICATION y alta inactiva. Variante inmutable. Años inclusivos 1885–2100 dentro de variante y generación. yearTo omitido al crear o null deja el extremo abierto hasta el menor límite vigente de ambas.
- uq_product_fitment reserva producto, variante e intervalo incluso inactivo, con COALESCE(year_to,9999). Pueden solaparse intervalos distintos. Dos activos VERIFIED de igual producto y variante con tipos contradictorios no pueden coincidir en ningún año.
- Cambiar años, tipo o fuente en PATCH general reinicia PENDING y limpia verifiedAt. Notas conservan el dictamen. Una revisión explícita puede actualizar la fuente. Solo VERIFIED recibe fecha del servidor. PENDING y REJECTED la limpian. Repetir un estado sin cambios conserva fecha y auditoría.
- SPECIFIC admite verificar con producto y fila activos. UNVERIFIED permite propuestas sin confirmación. UNIVERSAL no exige filas para publicar y bloquea altas, reactivaciones y cambios técnicos. No se reclasifica el producto. Crear, cambiar datos técnicos, reactivar o verificar requiere jerarquía activa incluido el segmento si existe. Desactivar conserva la decisión y las bajas de motos conservan el historial.

## 4.3.6 · Catálogo público

GET bajo `/public/products` para raíz, /featured, /categories, /brands, /:slug, /:slug/compatibilities y /:slug/related. Alias /by-slug/:slug para nombres reservados. Sin autenticación. [Contrato Angular completo](FRONTEND_API_CONTRACT.md) y [Postman](postman/Public-Products.postman_collection.json).

El [servicio](../src/modules/products/public/public-product.service.ts) selecciona publicaciones vigentes y padres activos. Filtra con EXISTS antes de paginar. Con motocicleta solo devuelve coincidencias verificadas actuales y, si se pide includeUniversal=true, universales diferenciados. Para ordenar o filtrar importes se exige currency. La API no envía mensajes de WhatsApp.

## MVP · archivos y catálogo de presentación

[Contrato completo Angular Admin](ADMIN_FRONTEND_API_CONTRACT.md). Bajo /admin/products/:productId/images:

| Método y recurso | Cuerpo y permisos |
|---|---|
| POST /upload?ext=png | Binario original image/png o formato compatible, 5 MiB, products.create. Devuelve 201 con imagen secundaria |
| GET /orphans | cursor opcional, products.read y products.delete. data con objectId y next |
| DELETE /orphans/:objectId | products.delete, sin referencias, más de 24 h. Devuelve data con objectId |

Las restricciones HTTPS de POST manual siguen vigentes. El prefijo lsg-managed está reservado al servidor. DELETE de imagen administrada puede responder con cleanupPending y object. GET /public/media/:uuid.webp entrega objetos visibles bajo control del servidor. GET /public/demo-images/:filename solo funciona en desarrollo. Véase [Storage](FIREBASE_STORAGE_SETUP.md). Las rutas públicas de catálogo mantienen sus DTO, con soporte de URL relativa de imagen.
