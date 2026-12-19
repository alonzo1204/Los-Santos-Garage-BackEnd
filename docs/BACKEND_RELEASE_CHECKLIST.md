# Control de salida del backend · 19 de diciembre de 2026

| Control | Evidencia y condición de cierre |
|---|---|
| Build local | Node 24. npm.cmd test con destino offline, typecheck, typecheck:tests, lint y build aprobados. |
| Dependencias | npm audit inicial con 1 crítico y 5 moderados en herramientas. Producción sin avisos. Overrides de cross-spawn, glob y minimatch, auditoría completa posterior en cero. Probar el CLI de migraciones en ventana autorizada antes de desplegar por el salto mayor de glob. |
| Aplicación | JWT y refresh revocable, cookie HttpOnly, RBAC de producto y publicación separados, auditoría, límites globales y de autenticación, CORS por origen, SQL parametrizado y TLS verificado al activar SSL. Revalidar cookies, logs redactados, IP efectiva y bloqueo de orígenes en staging. |
| Datos | Ver [cobertura](CATALOG_COVERAGE_REPORT.md). No usar el dump local para staging ni producción. Exigir replay vacío y smoke global tras la carga autorizada. |
| Integración | Checkout dedicado con código runtime, lockfile y [huellas](integration/run.ps1) locales actualizadas sobre f3592c2. Preflight Local, npm ci --ignore-scripts y build aprobados. Falta Tests con el operador y prueba del marcador clean. El 31/31 anterior no certifica esta revisión. |
| Firebase | Falta validación real en bucket privado. Seguir únicamente la [guía ADC](FIREBASE_STORAGE_SETUP.md). Revisar rechazo por permisos, tamaño de 5 MiB, 16 MP, firma, MIME y formato, WebP de hasta 2000 px, lectura mediada, baja por generación y recuperación de huérfanos tras 24 h. |
| Railway | Sin despliegue. [Variables y procedimiento](PRODUCTION_DEPLOYMENT.md). Base nueva privada, SSL, pool por proceso, proxy validado, secretos independientes, HTTPS, CORS, roles mínimos, migraciones aprobadas, copia y restauración ensayada. Validar WhatsApp, health y cierre por SIGTERM. |

## Ejecución

Local desde el checkout principal con configuración de desarrollo preexistente.

```powershell
npm.cmd run build
npm.cmd start
```

Para recarga en desarrollo usar npm.cmd run dev. Para Railway preparar npm ci --include=dev y npm run build, inicio npm start, puerto de la plataforma y salud /api/v1/health/ready. No habilitar tráfico ni ejecutar automáticamente migraciones. Comprobar que la base carece de demostraciones.

En una consola limpia del propietario sin elevación, con autorización de filas sintéticas y limpieza, usar el [procedimiento protegido](INTEGRATION_TEST_SETUP.md). Ejecutar exclusivamente Tests si Local sigue conforme.

```powershell
Set-Location "$env:LOCALAPPDATA\LSG-Integration-Tests"
& .\docs\integration\run.ps1 -Stage Tests
```

Confirmar TEST-31 e introducir el secreto únicamente en el prompt seguro. Exigir PASS_31_CLEAN_19_HISTORY_8_SCHEMA_ACL_UNCHANGED. Ante fallo conservar el manifiesto y parar. No repetir grants.

El cierre de desarrollo requiere evidencia sobre la carga y la regresión física. Staging requiere además entorno y secretos propios. Producción requiere ensayo de staging, recuperación, Storage y autorización de despliegue.
