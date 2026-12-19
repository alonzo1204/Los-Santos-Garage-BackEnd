# Contrato Angular · Catálogo 4.3.6

Base local predeterminada `http://127.0.0.1:3000/api/v1`. Usar la URL configurada para cada entorno y registrar el origen Angular en CORS. GET sin JWT, registro ni cookies. Usar HttpParams para codificar texto y encodeURIComponent para segmentos. [Colección Postman](postman/Public-Products.postman_collection.json) con ejemplos sintéticos de las nueve solicitudes. Sustituir slug y variantId por datos visibles del entorno autorizado.

## Rutas relativas a /public/products

| GET | Respuesta | Parámetros |
|---|---|---|
| raíz | Page<Card> | Filtros y orden completos |
| /featured | Page<Card> | Igual, rechaza isFeatured=false |
| /categories y /brands | Page<Reference> | page, limit. Solo valores con productos visibles, sin filtros adicionales |
| /:slug o /by-slug/:slug | Success<Detail> | Sin parámetros. Usar el alias solo para los slugs reservados featured, categories y brands |
| /:slug/compatibilities | Page<Fit> | page, limit y filtros de moto |
| /:slug/related | Page<Card> | page y limit de 1 a 12, predeterminado 6. Misma categoría o marca, excluye el origen |

Las rutas hijas tienen prioridad. Por ejemplo, /by-slug/related devuelve los relacionados del producto con slug by-slug. Para el detalle de un producto cuyo slug sea related, usar /related. Para los relacionados de featured, usar /featured/related.

El selector reutiliza GET /public/motorcycles/{brands,segments,models,generations,variants} y el detalle por /:id. Ver [API](API.md). No enviar el JWT administrativo ni consumir /admin desde la tienda.

## Tipos propuestos

```ts
type ID = string
type Money = string // decimal con dos posiciones
type Currency = 'PEN' | 'USD'
type Availability = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'ON_REQUEST' | 'PREORDER'
type Fitment = 'DIRECT' | 'REQUIRES_MODIFICATION'
type Compatibility = 'SPECIFIC' | 'UNIVERSAL' | 'UNVERIFIED'
type ProductType = 'PART' | 'TOOL' | 'CONSUMABLE' | 'ACCESSORY'
type Success<T> = { success: true, data: T }
type Page<T> = Success<T[]> & { pagination: {
  page: number, limit: number, total: number, totalPages: number,
  hasNextPage: boolean, hasPreviousPage: boolean
} }
type Failure = { success: false, message: string, code: string, errors?: unknown }
interface Reference { id: ID, name: string, slug: string }
interface Photo { url: string, altText: string | null }
interface Fit {
  variantId: ID, variant: string, generationId: ID, generation: string,
  motorcycleModelId: ID, motorcycleModel: string, motorcycleBrandId: ID, motorcycleBrand: string,
  yearFrom: number, yearTo: number | null, fitmentType: Fitment, verificationStatus: 'VERIFIED'
}
interface Card {
  id: ID, slug: string, sku: string, title: string, shortDescription: string | null,
  productType: ProductType, category: Reference, brand: Reference | null, image: Photo | null,
  currency: Currency, regularPrice: Money | null, salePrice: Money | null, effectivePrice: Money | null,
  priceOnRequest: boolean, availability: Availability, isFeatured: boolean,
  compatibilityType: Compatibility,
  match: null | { kind: 'UNIVERSAL' } | { kind: 'VERIFIED', fitmentTypes: Fitment[] }
}
interface Detail extends Card {
  description: string | null, condition: 'NEW' | 'USED' | 'REFURBISHED',
  unitOfMeasure: 'UNIT' | 'PAIR' | 'SET' | 'KIT' | 'LITER' | 'METER' | 'KILOGRAM',
  seoTitle: string | null, seoDescription: string | null, images: Photo[],
  attributes: { key: string, label: string, value: unknown, unit: string | null }[],
  compatibilities: Fit[]
}
```

## Consultas

- page 1–10000, limit 1–50, valores iniciales 1 y 20. Una página vacía mantiene total. totalPages=0 sin coincidencias. Parámetros únicos, booleanos true o false en texto. Los desconocidos devuelven 400.
- search de 2 a 100 caracteres. Busca subcadena literal en título, nombre técnico y SKU sin distinguir mayúsculas. OEM y MPN requieren coincidencia exacta normalizada sin guiones ni espacios. No se devuelven identificadores internos.
- categoryId y brandId del repuesto son UUID. productType, compatibilityType, currency y availability usan los tipos anteriores. isFeatured y onSale son booleanos.
- minPrice y maxPrice inclusivos, positivos con hasta dos decimales. currency obligatoria para rangos, price_asc y price_desc. Se compara el precio efectivo. Las cotizaciones quedan al final en ambos sentidos y fuera de rangos. Mostrar "Consultar" cuando priceOnRequest, sin sustituir null por cero. No ocultar agotados, bajo pedido o preventa.
- sortBy admite commercial (orden comercial y publicación descendente), newest, name, price_asc, price_desc y relevance con search (SKU o identificador exacto, título exacto y resto). Predeterminado relevance al buscar y commercial en otro caso. Desempate por id.
- Moto por motorcycleBrandId, motorcycleModelId, generationId, variantId (UUID) y year entero 1885–2100. Los ID combinados deben resolver una misma rama activa. El año se comprueba en la intersección de variante, generación y compatibilidad. Extremos inclusivos. yearTo null solo si no hay cierre efectivo.
- Con selección se exigen coincidencias SPECIFIC activas verificadas. includeUniversal=true agrega universales sin promesa por variante. Con un único ID de moto inexistente o inactivo, o con año fuera de la rama seleccionada, la página queda vacía (200) incluso para universales. Varios ID sin rama activa común devuelven 400 INVALID_MOTORCYCLE_FILTER. Si solo se indica el año sin ID, los universales siguen siendo independientes del catálogo de motos. UNVERIFIED nunca es coincidencia positiva. Sin selección, match es null. DIRECT indica instalación directa y REQUIRES_MODIFICATION exige adaptación. Si hay varios tipos en una búsqueda amplia, consultar la variante concreta. Detalle incluye hasta 20 intervalos, usar la ruta paginada para el resto.
- Solo listings publicados válidos con producto, categoría y marca opcional activos. Imagen principal activa, primera activa ordenada o null para placeholder local. Solo atributos públicos. Renderizar textos como texto plano. No hay storagePath ni operaciones de escritura.

## Ejemplos sintéticos completos

GET /api/v1/public/products?variantId=10000000-0000-4000-8000-000000000003&year=2021&currency=PEN&sortBy=price_asc

```json
{
  "success": true,
  "data": [
    {
      "id": "10000000-0000-4000-8000-000000000001",
      "slug": "cadena-520",
      "sku": "CAD-520",
      "title": "Cadena 520",
      "productType": "PART",
      "shortDescription": "120 eslabones",
      "currency": "PEN",
      "priceOnRequest": false,
      "availability": "IN_STOCK",
      "isFeatured": true,
      "compatibilityType": "SPECIFIC",
      "regularPrice": "150.00",
      "salePrice": "130.00",
      "effectivePrice": "130.00",
      "category": {
        "id": "10000000-0000-4000-8000-000000000002",
        "name": "Transmisión",
        "slug": "transmision"
      },
      "brand": null,
      "image": {
        "url": "https://example.invalid/chain.jpg",
        "altText": "Cadena"
      },
      "match": {
        "kind": "VERIFIED",
        "fitmentTypes": [
          "DIRECT"
        ]
      }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1,
    "hasPreviousPage": false,
    "hasNextPage": false
  }
}
```

GET /api/v1/public/products/cadena-520

```json
{
  "success": true,
  "data": {
    "id": "10000000-0000-4000-8000-000000000001",
    "slug": "cadena-520",
    "sku": "CAD-520",
    "title": "Cadena 520",
    "productType": "PART",
    "shortDescription": "120 eslabones",
    "currency": "PEN",
    "priceOnRequest": false,
    "availability": "IN_STOCK",
    "isFeatured": true,
    "compatibilityType": "SPECIFIC",
    "regularPrice": "150.00",
    "salePrice": "130.00",
    "effectivePrice": "130.00",
    "category": {
      "id": "10000000-0000-4000-8000-000000000002",
      "name": "Transmisión",
      "slug": "transmision"
    },
    "brand": null,
    "image": {
      "url": "https://example.invalid/chain.jpg",
      "altText": "Cadena"
    },
    "match": null,
    "description": "Cadena para transmisión",
    "condition": "NEW",
    "unitOfMeasure": "UNIT",
    "seoTitle": null,
    "seoDescription": null,
    "images": [
      {
        "url": "https://example.invalid/chain.jpg",
        "altText": "Cadena"
      }
    ],
    "attributes": [
      {
        "key": "pitch",
        "label": "Paso",
        "value": 520,
        "unit": null
      }
    ],
    "compatibilities": [
      {
        "variantId": "10000000-0000-4000-8000-000000000003",
        "variant": "Base",
        "generationId": "10000000-0000-4000-8000-000000000004",
        "generation": "Serie 1",
        "motorcycleModelId": "10000000-0000-4000-8000-000000000005",
        "motorcycleModel": "Modelo A",
        "motorcycleBrandId": "10000000-0000-4000-8000-000000000006",
        "motorcycleBrand": "Marca A",
        "yearFrom": 2018,
        "yearTo": 2024,
        "fitmentType": "DIRECT",
        "verificationStatus": "VERIFIED"
      }
    ]
  }
}
```

## Errores y WhatsApp

400 VALIDATION_ERROR o INVALID_MOTORCYCLE_FILTER requiere corregir filtros. 403 CORS_NOT_ALLOWED requiere revisar el origen. 404 para un slug ausente o invisible, también en relacionados y compatibilidades. Ante 429 RATE_LIMIT_EXCEEDED esperar antes de reintentar. Para 500 mostrar un aviso genérico. Ejemplo de 404:

```json
{"success":false,"message":"Product not found","code":"PRODUCT_NOT_FOUND"}
```

Angular arma el mensaje con title, sku, slug o URL canónica del frontend, currency y effectivePrice o “precio a consultar”. Añadir la moto y el año seleccionados desde el estado del selector. No atribuir verificación sin comprobar match o la ruta de compatibilidades. Usar solo el número internacional autorizado por configuración, en dígitos. Ocultar la acción si falta. Construir https://wa.me/ seguido del número y ?text= con encodeURIComponent del mensaje, y abrir únicamente al pulsar. El backend no envía mensajes ni procesa pagos.

## Imágenes, moneda y presentación · Prompt 17

Photo.url admite HTTPS autorizado o una ruta relativa al origen de la API que empieza por /api/v1/public/media/ o, solo en desarrollo, /api/v1/public/demo-images/. Resolver con `new URL(photo.url, apiBase).href` usando base absoluta. No agregar Bearer a imágenes externas, ni almacenar parámetros de descarga. Para placeholder null usar un recurso local. Las ilustraciones DEMO son provisionales. Las publicaciones LSG-DEMO- usan precios y disponibilidad simulados. No comunicar existencias reales.

El selector de moto debe consultar listas por padre. Si un modelo no tiene generación documentada, mostrar ese estado sin elegir una variante de otro modelo. Usar la selección Kawasaki, Ninja 500, US, 2025 para la [presentación](DEMO_PRESENTATION.md). El número de WhatsApp aún debe configurarse de forma autorizada. [Contrato privado](ADMIN_FRONTEND_API_CONTRACT.md).

## Selector internacional y medios

Usar GET /public/motorcycles/brands y /segments. En /public/motorcycles/models filtrar por brandId y opcionalmente segmentId. En /public/motorcycles/generations usar modelId. En /public/motorcycles/variants usar generationId y opcionalmente market. year acota generaciones y variantes. page inicia en 1, limit predeterminado 20 y máximo 100. Usar search y reiniciar la página y selecciones descendientes al cambiar de padre. No elegir la primera generación automáticamente.

Mostrar el mercado real y el código de tipo. En NL los años son extremos de matriculaciones observadas. US y USA son valores históricos diferentes. Dejar sin especificar los campos nulos. Usar el UUID de variante para consultar productos y presentar solo aplicaciones confirmadas por la API. No inferir equivalencias entre mercados ni disponibilidad en Perú.

Resolver rutas /api/v1/public/ con `new URL(image.url, new URL(apiBase).origin).href` para una apiBase absoluta. Conservar enlaces HTTPS autorizados. No adjuntar credenciales administrativas a imágenes. Los placeholders demo requieren desarrollo. WhatsApp usa el contacto configurado de la tienda y texto codificado con encodeURIComponent, sin tokens ni información interna.
