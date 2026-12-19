# Angular Admin · contrato HTTP v1

Base local http://127.0.0.1:3000/api/v1. Usar la base de configuración por entorno. JSON salvo subida binaria. Nunca exponer la contraseña PostgreSQL, JWT_SECRET ni claves de servicio. Ver [API](API.md) y [contrato de tienda](FRONTEND_API_CONTRACT.md).

## Identidad y autorización

- POST /auth/login con {email,password}. POST /auth/refresh y POST /auth/logout con cuerpo vacío. En estas tres operaciones y PATCH /auth/change-password enviar X-LSG-Client con valor admin, origen autorizado y withCredentials=true. No se admiten peticiones de autenticación cross-site. Usar dominios del mismo sitio y HTTPS en producción.
- Login y refresh devuelven Success<Session>. Guardar accessToken en memoria y enviar Authorization con esquema Bearer en consultas administrativas. La cookie HttpOnly de refresh rota y solo la maneja el navegador. No registrar tokens ni persistirlos en localStorage. Ante 401, serializar una renovación y reintentar una vez. Si falla, limpiar el estado. Evitar reintentar a ciegas una escritura con resultado incierto.
- GET /auth/me devuelve Success<Profile>. Construir new Set(profile.permissions) al entrar, renovar o recuperar sesión. Ocultar controles según cada código y respetar 403 incluso con pantalla ya abierta. El nombre de rol no sustituye permisos. No existen rutas CRUD de roles o usuarios en este contrato.
- PATCH /auth/change-password requiere además Bearer y {currentPassword,newPassword,confirmPassword}. Mínimo 12 caracteres para nueva clave y máximo bcrypt de 72 bytes. Vuelve a login tras revocar sesiones. Logout limpia cookie.

```ts
type Id = string
type Success<T> = {success:true, message?:string, data:T}
type Failure = {success:false, code:string, message:string, errors?:{field:string,message:string}[]}
type Page<T> = Success<T[]> & {pagination:{page:number,limit:number,total:number,totalPages:number,hasNextPage:boolean,hasPreviousPage:boolean}}
interface Profile { id:Id, email:string, firstName:string, lastName:string, role:{id:Id,code:string,name:string}, permissions:string[] }
interface Session {accessToken:string, tokenType:'Bearer', expiresIn:number, user:Profile}
type Stored<T> = T & {id:Id, createdAt:string, updatedAt:string}
type Named = {name:string, description?:string|null, isActive?:boolean}
type Brand = Named & {countryCode?:string|null,logoUrl?:string|null,websiteUrl?:string|null}
type MotoBrand = Brand & {isFeatured?:boolean,sortOrder?:number}
type Segment = Named
type ModelInput = Named & {brandId:Id,segmentId?:Id|null,imageUrl?:string|null}
type Years = {yearFrom:number,yearTo?:number|null}
type Generation = Named & Years & {modelId:Id,manufacturerCode?:string|null,imageUrl?:string|null}
type Variant = Named & Years & {
  generationId:Id,manufacturerCode?:string|null,engineCode?:string|null,
  displacementCc?:number|null,cylinderCount?:number|null,hasAbs?:boolean|null,market?:string,
  fuelType?:'GASOLINE'|'ELECTRIC'|'HYBRID'|'DIESEL'|'OTHER',transmissionType?:string|null,
  imageUrl?:string|null,specifications?:Record<string,unknown>|null
}
type Category = Named & {parentId?:Id|null,imageUrl?:string|null,sortOrder?:number}
type Product = Named & {
  sku:string,categoryId:Id,brandId?:Id|null,internalNotes?:string|null,
  productType?:'PART'|'CONSUMABLE'|'ACCESSORY'|'TOOL',compatibilityType?:'UNIVERSAL'|'SPECIFIC'|'UNVERIFIED',
  condition?:'NEW'|'USED'|'REFURBISHED',unitOfMeasure?:'UNIT'|'PAIR'|'SET'|'KIT'|'LITER'|'METER'|'KILOGRAM',
  weightGrams?:string|null,lengthMm?:string|null,widthMm?:string|null,heightMm?:string|null
}
type Identifier = {identifierType:'OEM'|'MPN'|'EAN'|'UPC'|'BARCODE'|'ALTERNATIVE',value:string,manufacturer?:string|null,isPrimary?:boolean}
type Listing = {
  productId:Id,title:string,shortDescription?:string|null,description?:string|null,
  currency?:'PEN'|'USD',regularPrice?:string|null,salePrice?:string|null,priceOnRequest?:boolean,
  availability?:'IN_STOCK'|'LOW_STOCK'|'OUT_OF_STOCK'|'ON_REQUEST'|'PREORDER',
  isFeatured?:boolean,sortOrder?:number,seoTitle?:string|null,seoDescription?:string|null
}
type ListingView = Stored<Listing> & {status:'DRAFT'|'PUBLISHED'|'ARCHIVED',publishedAt:string|null}
type Photo = {url:string,storagePath?:string|null,altText?:string|null,isPrimary?:boolean,isActive?:boolean,sortOrder?:number}
type Attribute = {attributeKey:string,label:string,value:string|number|boolean|unknown[]|Record<string,unknown>,unit?:string|null,isPublic?:boolean,sortOrder?:number}
type Fit = Years & {variantId:Id,fitmentType?:'DIRECT'|'REQUIRES_MODIFICATION',sourceReference?:string|null,notes?:string|null,isActive?:boolean}
type Review = {verificationStatus:'PENDING'|'VERIFIED'|'REJECTED',sourceReference?:string|null}
type FitView = Stored<Fit> & Review & {productId:Id,verifiedAt:string|null}
```

Las interfaces representan entradas y proyecciones mínimas. Un alta devuelve normalmente 201 Success<Stored<T>>, la lectura o edición devuelve 200. El servidor añade slug donde aplica, productId a hijos y normalizedValue a identificadores. Fechas ISO. No reenviar modelos completos. PATCH requiere subconjunto no vacío de campos editables. Las listas devuelven Page<T> con page=1 y limit=20 por defecto, máximo 100 por página. Índice máximo 100000 para motos y 10000 para productos. En query, booleanos como true o false sin repetir claves.

## Motocicletas

En /admin/motorcycles/{recurso} usar GET lista y GET /:id con motorcycles.read. POST, PATCH /:id y DELETE /:id con motorcycles.manage. DELETE desactiva. Cuerpos según brands → MotoBrand, segments → Segment, models → ModelInput, generations → Generation, variants → Variant. Elegir padres antes de hijos. No asumir que segmentId sea obligatorio. Años inclusivos. Consultas search, isActive y featured para marcas, brandId y segmentId para modelos, modelId para generaciones, generationId, market, minCc y maxCc para variantes, year donde proceda.

Ejemplo POST /admin/motorcycles/models

```json
{"brandId":"10000000-0000-4000-8000-000000000001","name":"Modelo de prueba"}
```

## Productos

Rutas relativas a /admin/products. Todos los ID son UUID. GET en colección devuelve lista. GET /:id existe para productos, marcas, categorías, identificadores y listings. POST crea y PATCH /:id edita.

| Recurso | Entrada y acciones | Permisos y filtros |
|---|---|---|
| raíz y /brands | Product o Brand. PATCH /:id/status solo {isActive}. DELETE /:id en producto desactiva | products.read, create, update o delete según operación. Desactivar producto exige delete, estado de marca exige update |
| /categories | Category, PATCH /:id/status. GET /tree devuelve árbol sin paginar con inactivas | categories.read o categories.manage. parentId UUID o root |
| /:productId/identifiers | Identifier, DELETE /:id físico. Un principal por tipo | products.read/create/update/delete. search, identifierType, isPrimary, sortBy newest, oldest, value_asc, value_desc, type_asc |
| /listings | Listing, PATCH sin productId. Sin DELETE. Leer ListingView | listings.read/create/update. search, productId, currency, availability, status, isFeatured, sortBy newest, oldest, updated, title_asc, title_desc o sort_order |
| /:productId/images | Photo. PATCH sin estado ni principal. DELETE físico | products.read/create/update/delete. Primaria al crear exige además update |
| /:productId/attributes | Attribute, DELETE físico. Clave normalizada snake_case única por producto | products.read/create/update/delete. Solo isPublic=true aparece en tienda |
| /:productId/compatibilities | Fit, PATCH sin variantId ni isActive, DELETE físico | products.read/create/update/delete. variantId, fitmentType, verificationStatus, isActive |

Los sufijos abreviados conservan el prefijo del permiso. Productos, marcas y categorías admiten search, isActive y sortBy name_asc, name_desc, newest u oldest. Productos añade sku_asc, sku_desc, updated y filtros brandId, categoryId, productType, compatibilityType, condition y unitOfMeasure. Imágenes y atributos solo page y limit. Las bajas de hijos pueden devolver {id,productId} en data.

POST /admin/products/listings crea un borrador. Los importes se transmiten en texto decimal positivo, salePrice menor que regularPrice. Para cotización usar priceOnRequest=true con ambos importes null. Nunca comparar monedas distintas.

```json
{"productId":"10000000-0000-4000-8000-000000000002","title":"Filtro de aceite","currency":"PEN","regularPrice":"49.90","availability":"ON_REQUEST"}
```

PATCH /listings/:id/status recibe {action}. PUBLISH y UNPUBLISH requieren listings.publish. ARCHIVE y RESTORE requieren listings.archive. No desactivar un producto publicado. listings.manage no sustituye los códigos granulares. Estado de imagen y compatibilidad en PATCH /:id/status con {isActive}, products.update para activar y products.delete para desactivar. PATCH de imagen /:id/primary con {isPrimary} exige products.update. PATCH de compatibilidad /:id/verification con Review requiere products.update y motorcycles.manage. Solo SPECIFIC activo con padres vigentes admite VERIFIED. Cambio de años, tipo o fuente en edición ordinaria reinicia PENDING. No enviar verifiedAt.

## Archivos

En /admin/products/:productId/images enviar POST /upload?ext=jpg con el File como cuerpo binario y Content-Type image/jpeg, sin FormData. Extensiones jpeg, jpg, png, webp o avif, máximo 5 MiB. products.create. Retorna 201 con data del registro activo, inicialmente secundario. El servidor genera el nombre. Para URL relativa usar new URL(url, apiOrigin). No editar url ni storagePath de un objeto administrado.

```ts
const ext = file.name.split('.').pop()?.toLowerCase()
const request$ = http.post<Success<Stored<Photo>>>(base + '/admin/products/' + productId +
  '/images/upload?ext=' + encodeURIComponent(ext ?? ''), file, {headers:{'Content-Type':file.type}})
```

El interceptor agrega Bearer únicamente a la API de confianza. DELETE /:imageId puede devolver data.cleanupPending y data.object tras una baja lógica en SQL pendiente de limpieza externa. GET /orphans?cursor=… exige products.read y products.delete, responde {success:true,data:[{objectId}],next}. Continuar mientras next sea distinto de null aunque data esté vacío. DELETE /orphans/:objectId requiere products.delete, más de 24 horas y ausencia de referencias.

## Errores

400 VALIDATION_ERROR incluye errors con field y message. 400 INVALID_IMAGE indica que tipo, extensión o bytes no coinciden. 401 autenticar, 403 revisar permisos u origen, 404 recargar selección, 409 conflicto de estado o pertenencia, 413 tamaño excesivo, 429 esperar, 500 fallo interno y 503 STORAGE_UNAVAILABLE revisar configuración. Ejemplo:

```json
{"success":false,"message":"Image storage unavailable","code":"STORAGE_UNAVAILABLE"}
```

No exponer notas internas ni rutas físicas en componentes públicos. La tienda usa [DTOs independientes](FRONTEND_API_CONTRACT.md).

## Selector internacional y medios

Usar GET /public/motorcycles/brands y /segments. En /public/motorcycles/models filtrar por brandId y opcionalmente segmentId. En /public/motorcycles/generations usar modelId. En /public/motorcycles/variants usar generationId y opcionalmente market. year acota generaciones y variantes. page inicia en 1, limit predeterminado 20 y máximo 100. Usar search y reiniciar la página y selecciones descendientes al cambiar de padre. No elegir la primera generación automáticamente.

Mostrar el mercado real y el código de tipo. En NL los años son extremos de matriculaciones observadas. US y USA son valores históricos diferentes. Dejar sin especificar los campos nulos. Usar el UUID de variante para consultar productos y presentar solo aplicaciones confirmadas por la API. No inferir equivalencias entre mercados ni disponibilidad en Perú.

Resolver rutas /api/v1/public/ con `new URL(image.url, new URL(apiBase).origin).href` para una apiBase absoluta. Conservar enlaces HTTPS autorizados. No adjuntar credenciales administrativas a imágenes. Los placeholders demo requieren desarrollo. WhatsApp usa el contacto configurado de la tienda y texto codificado con encodeURIComponent, sin tokens ni información interna.
