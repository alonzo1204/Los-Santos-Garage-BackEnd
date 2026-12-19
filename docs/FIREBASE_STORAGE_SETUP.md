# Imágenes administradas en Firebase Storage

## Elección

Firebase Storage utiliza un [bucket de Google Cloud Storage](https://firebase.google.com/docs/storage/admin/start). Se usa @google-cloud/storage en el backend con Application Default Credentials (ADC). El cliente entrega bytes al backend con JWT LSG. Así se comprueban permiso, pertenencia, tamaño, formato y contenido antes de persistir. No hay claves en Angular, enlaces firmados vencidos en base ni URLs de descarga con tokens. El coste es tráfico por el backend. Las imágenes por enlace anteriores siguen admitiendo HTTPS sin parámetros salvo alt=media.

## Activación pendiente del propietario

1. Preparar un bucket privado independiente por entorno. Bloquear acceso público, negar lecturas y escrituras anónimas en Firebase y evitar permisos IAM públicos. La aplicación usa IAM, no las credenciales de usuario de Firebase. Limitar la identidad de ejecución a creación, consulta, listado y eliminación de objetos en el bucket dedicado. Acotar el prefijo lsg-managed/ cuando la política lo admita. No conceder administración del proyecto.
2. Definir FIREBASE_STORAGE_BUCKET con el nombre del bucket sin gs://. Proveer ADC por identidad de servicio o GOOGLE_APPLICATION_CREDENTIALS apuntando a un archivo privado montado fuera del repositorio y de la imagen. No guardar el JSON en Git. Sin bucket, las operaciones de almacenamiento fallan con 503.
3. Ejecutar typecheck, build y pruebas. En staging autorizado validar subida real, descarga pública de producto publicado, denegación de borrador, consulta de huérfanos y borrado. No se aprovisionó Firebase ni se probó un bucket remoto en esta entrega.

## Flujo

Ver [contrato administrativo](ADMIN_FRONTEND_API_CONTRACT.md). El [router](../src/modules/products/images/media.routes.ts) usa products.create, producto existente y lectura binaria de hasta 5 MiB. [Storage](../src/modules/products/images/storage.ts) coteja extensión, MIME, firma y decodificación con [Sharp](https://sharp.pixelplumbing.com/api-constructor/), limita a 16 millones de píxeles y una página, recodifica a WebP sin EXIF y reduce a 2000 × 2000 como máximo. Se aceptan JPEG, PNG, WebP y AVIF compatibles. No admitir SVG de usuario, rutas de archivo o multipart.

La clave tiene UUID de producto y UUID aleatorio del servidor. [Precondiciones de generación](https://cloud.google.com/storage/docs/request-preconditions) impiden sustituir otro objeto y borrar una versión cambiada. Se valida CRC32C y se confirma propiedad, tipo, tamaño y generación. La fila y auditoría comparten transacción. La imagen nace secundaria. Para hacerla principal usar el endpoint autorizado correspondiente.

GET /api/v1/public/media/{uuid}.webp comprueba visibilidad vigente, imagen activa y clave exacta antes de servir bytes. Las respuestas públicas excluyen storagePath. Los ilustradores locales de desarrollo usan /api/v1/public/demo-images/ y no requieren Firebase.

## Recuperación

SQL y el bucket no comparten una transacción. Si falla el alta tras escribir bytes, el objeto queda privado. La baja SQL auditada precede a la eliminación de la generación verificada. Si el bucket no confirma el borrado se devuelve cleanupPending. Pasadas 24 horas, un operador con products.read y products.delete puede paginar GET /admin/products/:productId/images/orphans y revisar objetos sin fila. DELETE en esa ruta con /:objectId revalida propiedad, edad y ausencia de referencias, y audita la solicitud antes de llamar al proveedor. No eliminar por prefijo. Nunca borrar archivos HTTPS externos. Revisar manualmente objetos cuyo producto ya no exista y alertas de costes y retención.
