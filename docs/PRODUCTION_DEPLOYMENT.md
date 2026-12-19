# Preparación de producción · sin despliegue

## Construcción

- [Plantilla sin secretos](production.env.example). Configurar las [variables de Railway](https://docs.railway.com/guides/variables) en el servicio correcto. No copiar .env de desarrollo. Node 24, npm ci --include=dev, npm run typecheck, npm run typecheck:tests, npm run lint, npm test y npm run build. Usar la arquitectura final para las dependencias nativas bcrypt y sharp. No omitir los paquetes opcionales de plataforma. Comprobar npm audit --omit=dev tras cambios de lockfile. uuid 11.1.1 se fija para los consumidores CommonJS, revisar al actualizar Sequelize o el cliente de Google.
- Inicio npm start, que carga dist/server.js. PORT debe llegar de la plataforma. El servidor valida modelos y conexión antes de atender. Probar GET /api/v1/health y usar /api/v1/health/ready para el [healthcheck de Railway](https://docs.railway.com/deployments/healthchecks). Mantener supervisión independiente. El proceso maneja SIGTERM y SIGINT, cierra HTTP y pool en un plazo de 10 segundos.
- Fijar API_PREFIX=/api/v1 para las rutas de medios persistidas. No publicar el directorio del repositorio como contenido estático. Ningún dataset demo, backup ni credencial debe ir al almacenamiento comercial.

## Variables

| Grupo | Requisito |
|---|---|
| NODE_ENV, PORT, LOG_LEVEL | production, puerto inyectado, info o warn. Logs estructurados sin trazas privadas |
| DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD | Solo PostgreSQL de producción independiente. Variables separadas, no basta DATABASE_URL. No usar el puerto reservado a integración ni la base de desarrollo |
| DB_SSL | true con servidor TLS y certificados confiables. rejectUnauthorized activo. Si corresponde usar CA montada y NODE_EXTRA_CA_CERTS. No desactivar validación |
| JWT_SECRET | Obligatorio, secreto aleatorio exclusivo, al menos 64 caracteres. Prever rotación y reautenticación |
| JWT_EXPIRES_IN, JWT_ISSUER, JWT_AUDIENCE, BCRYPT_ROUNDS | 900 segundos, identificadores separados por entorno y coste según pruebas |
| AUTH_COOKIE_SECURE, AUTH_COOKIE_SAME_SITE, AUTH_COOKIE_NAME, REFRESH_TOKEN_EXPIRES_DAYS | true, lax, nombre privado y 7 días por defecto. La protección CSRF rechaza cross-site incluso con SameSite=None |
| CORS_ORIGINS | Lista exacta de orígenes Angular HTTPS separados por comas sin barras finales. Admin y API deben compartir sitio |
| TRUST_PROXY_HOPS | 0 por defecto. Usar 1 solo tras demostrar un único proxy confiable que reemplaza X-Forwarded-For, sin ruta directa más corta |
| FIREBASE_STORAGE_BUCKET y ADC | Necesarios para [archivos administrados](FIREBASE_STORAGE_SETUP.md). No usar secretos en cliente |
| BUSINESS_WHATSAPP | Opcional, 8–15 dígitos autorizados. Angular necesita configuración pública explícita. No se publica automáticamente desde env |
| BUSINESS_NAME, BUSINESS_CURRENCY, BUSINESS_TIMEZONE | Opcionales, verificar PEN y America/Lima. Las publicaciones conservan su moneda |

Pool por proceso de 0 a 10, adquisición 30 s, reposo 10 s. Reservar conexiones para mantenimiento y migrador. Rate limiting en memoria por instancia, global de 300 solicitudes cada 15 minutos e independientes en autenticación. Comprobar IP efectiva y escalado antes de añadir réplicas.

## Apertura controlada

1. Crear base vacía independiente y roles mínimos de migración y aplicación. Probar restauración de backup privado en un entorno descartable previamente autorizado. Definir retención, cifrado, RPO y RTO.
2. Inspeccionar migraciones, historial, certificado, destino y privilegios. Exigir aprobación de cada ventana. No ejecutar migraciones automáticamente al arrancar. El CLI y sus credenciales deben revisarse específicamente para producción. No ejecutar seeders globales. Registrar roles y permisos de negocio solo con aprobación nominal. Nunca reutilizar las cuentas de desarrollo.
3. Comprobar que no existen SKU LSG-DEMO-, imágenes provisionales ni valores simulados. La API los oculta fuera de development como defensa adicional. No promover el dump de presentación.
4. Validar el bucket y URLs, permisos de lectura y borrado, login, refresh, logout, origen Angular, aislamiento entre productos, WhatsApp y navegación móvil. Verificar logs, 401/403, 429 y expiración. Las pruebas de catálogo de scripts/catalog son exclusivas de desarrollo.
5. Antes de exponer tráfico ejecutar staging y pruebas físicas sobre el nuevo build con autorización específica. Ante fallo detener exposición y volver a la versión compatible. No revertir datos ni esquema automáticamente.
