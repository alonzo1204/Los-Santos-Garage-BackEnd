# Carga de catálogo de desarrollo

## Clasificación y equipamiento · 21 de diciembre de 2026

Usar [fetch.cjs](../scripts/catalog/fetch.cjs) para obtener las páginas gear y category junto con las fuentes globales. Con la caché correspondiente ejecutar `node scripts/catalog/classify.cjs` y revisar el diff de technical.json. Ejecutar `node scripts/catalog/cli.cjs enrich-plan` y revisar también newSegments. Cada aplicación requiere un nuevo respaldo verificado y aprobación del plan. Verificar después con el mismo plan y `npm run catalog:smoke -- classified`.

[Cobertura SQL](CATALOG_COVERAGE_REPORT.md). Trabajo local sin commit ni push. Sin cambios de esquema, API, permisos, integración ni producción. Los apartados siguientes son históricos.

## Corrección de catálogo · 21 de diciembre de 2026

Se actualizaron 6339 filas en lsg_development con respaldo privado y transacción. El plan aprobado coincidió con la huella revisada. Se conservaron los totales y las relaciones del catálogo. Para futuros lotes seguir el procedimiento de metadatos y revisar los campos opcionales aunque no haya altas pendientes.

[Informe de cobertura](CATALOG_COVERAGE_REPORT.md) · [Fuentes y criterios](GLOBAL_MOTORCYCLE_CATALOG.md). Cambios locales sobre aa77240, sin commit ni push. Sin cambios de esquema, rutas, permisos, integración ni producción.


## Verificación de metadatos · 19 de diciembre de 2026

El plan de altas y el de correcciones son independientes. Después de importar, ejecutar node scripts/catalog/cli.cjs enrich-plan y revisar la cobertura de campos opcionales. La simulación propone actualizar 6339 filas de desarrollo. Falta autorización y validación posterior. En esta revisión no se escribieron datos en PostgreSQL. [Criterios y procedimiento](GLOBAL_MOTORCYCLE_CATALOG.md). Sin cambios de esquema, rutas, permisos, integración ni producción.

## Prompt 18 · 19 de diciembre de 2026

Importación autorizada y confirmada en lsg_development el 19 de diciembre de 2026. Se insertaron 18 178 filas y se preservaron las anteriores, con 1352 coincidencias y cero conflictos. SQL confirmó 335 marcas, 5502 modelos, 5214 generaciones o tipos y 6970 variantes. La nueva planificación dio cero altas y cero conflictos. Pasó el smoke global. Sigue pendiente la regresión física de 31 casos en el checkout aislado. Pasaron 343 pruebas offline, ambos typechecks, lint, build y smoke de lectura de la base inicial. Ver [catálogo internacional](GLOBAL_MOTORCYCLE_CATALOG.md), [cobertura](CATALOG_COVERAGE_REPORT.md) y [condiciones de salida](BACKEND_RELEASE_CHECKLIST.md). La sección siguiente conserva la línea base histórica.

## Alcance y procedencia · 19 de diciembre de 2026

[Manifiesto público](../data/catalog/manifest.json) con las URL consultadas. [Modelos](../data/catalog/models.json) contiene 374 denominaciones con ID vPIC de 22 marcas. [NHTSA vPIC](https://vpic.nhtsa.dot.gov/api/) publica denominaciones de identificación de vehículos. Se filtró MY2025 de EE. UU. y se excluyeron marcas coincidentes por subcadena, nombres combinados, familias ambiguas y vehículos de cuatro ruedas identificados. Esto no prueba vigencia, generación, fabricación, versión técnica ni disponibilidad en Perú. Las denominaciones comerciales de la fuente todavía necesitan revisión regional. Los registros sin clasificación técnica confirmada quedan sin segmento. Las metas de 500 modelos, 850 generaciones y 1500 variantes continúan abiertas.

Se reutilizaron [taxonomías activas](../data/catalog/taxonomy.json) del desarrollo, sin IDs ni datos de usuarios. El importador añade marcas de la lista editorial solicitada y Electric. Mantener Indian Motorcycle, BMW Motorrad, EBC Brakes, HEL Performance y Hyper Naked como nombres existentes. Clasificar por uso dominante: Sport carretera, Supersport y Superbike según familia deportiva, Naked sin carenado, Adventure para viaje mixto, Dual Sport para doble propósito y Enduro para uso especializado. Electric solo si se requiere clasificar por propulsión. El modelo admite un segmento opcional. Se conservan 87 categorías y sus padres, incluidas las dos entradas históricas de catalinas, sin fusionarlas. Los nuevos productos usan transmision-catalinas. Se requiere una base ya poblada con estas categorías activas.

Una generación Ninja 500 con tres configuraciones US (Standard, ABS y SE ABS). Años 2024–2026 delimitan cobertura comprobada, no fin de fabricación. Ver [presentación de Kawasaki](https://content2.kawasaki.com/ContentStorage/KMC/PressReleases/765/2055db99-775c-4aed-977e-01e12a0a1c8e.pdf) y [aplicación oficial del parabrisas 99994-2008](https://www.kawasaki.com/en-us/shop/vehicle-accessories/none/999942008/tall-windshield-clear). Solo este accesorio tiene un MPN de fabricante y tres asociaciones DIRECT VERIFIED. No se extrapolaron a otras versiones o países. Se preservó el ZX-6R anterior.

Las [36 familias](../data/catalog/families.json) aportan 108 opciones genéricas simuladas sin marca ni identificadores inventados. [Generación del dataset](../scripts/catalog/dataset.cjs) añade el accesorio de ejemplo. SKU LSG-DEMO-, título y textos DEMO, precios y disponibilidad ficticios. Cada producto tiene dos ilustraciones locales, un atributo público y uno privado. No usar estos importes para ventas.

## Procedimiento de PowerShell

Solo en la raíz del checkout principal de Windows del operador. Usar Node 24, herramientas de PostgreSQL 18 y una sesión sin credenciales heredadas. El archivo local existente debe señalar development, localhost o 127.0.0.1, puerto 5432 y lsg_development. El [CLI](../scripts/catalog/cli.cjs) fija la conexión IPv4, verifica propietario, esquema, versión 18.4 y ocho nombres de migración. Rechaza entornos de prueba, Railway y producción. No admite URLs de sustitución. El destino Windows privado ya fue creado con ACL exclusiva del operador en %LOCALAPPDATA%\LSG-Catalog-Private. No apuntarlo a un enlace ni al repositorio. Si se trabaja en una máquina nueva, crear una carpeta privada vacía sin herencia, con control total únicamente del usuario local y herencia a archivos e hijos.

```powershell
npm.cmd run catalog:validate
npm.cmd run catalog:report
npm.cmd run catalog:backup
npm.cmd run catalog:plan
```

El backup personalizado se verifica con pg_restore --list y lectura completa hacia NUL. Se guarda SHA-256 lateral. No es una prueba de restauración. Antes de cada escritura comprobar la copia y su antigüedad menor a 24 horas. Protegerla como dato privado. El plan devuelve conteos por tabla, omisiones, conflictos y huella de la propuesta. No compartir archivos privados. Detenerse ante conflictos. La huella evita ejecutar un plan desactualizado y no sustituye aprobación humana.

**Solo con aprobación específica del nuevo plan** usar una opción, no todas. La carga ya ejecutada no requiere repetir estos comandos.

```powershell
npm.cmd run catalog:import:all -- <huella-del-plan>
# Alternativa por lotes
npm.cmd run catalog:plan -- motorcycles
npm.cmd run catalog:import:motorcycles -- <huella-motos>
npm.cmd run catalog:plan -- products
npm.cmd run catalog:import:products -- <huella-productos>
npm.cmd run catalog:report
npm.cmd run catalog:plan
```

Cada lote usa una transacción serializable y bloqueos de tablas de catálogo con espera limitada. Los slugs, marca y modelo, generación, mercado, SKU y claves por producto resuelven relaciones. Los UUID de altas se derivan de la clave natural. Una coincidencia previa se conserva. Una colisión incompatible detiene el lote. No hay actualizaciones automáticas. Antes del commit se verifican todas las versiones xmin anteriores, cantidades y repetición del plan sin altas. La ejecución completa añadió 1045 filas y omitió 307 coincidencias. Tras confirmar, el plan arrojó 0 nuevas, 1352 omitidas y 0 conflictos. Omitidas cuenta solo referencias del dataset. El reporte cuenta todas las filas.

## Recuperación

El manifiesto privado de altas pasa de .pending a .json al confirmar. Incluye el identificador de ejecución, tabla, ID y xmin. Si queda pendiente, detenerse y comprobar el estado de commit antes de resolverlo. No editar ni borrar manifiestos a ciegas. Tras un lote abortado sin commit, volver a planificar. Tras un lote parcial confirmado, continuar por ámbito con plan nuevo.

La reversión es destructiva y requiere una autorización separada y un backup reciente. Solo usar el UUID del manifiesto seleccionado. Comando de referencia: `npm.cmd run catalog:rollback -- <uuid> CONFIRM-ROLLBACK`. Se procesan las dependencias en orden inverso, comprobando FK, ID y versión de fila. Si una fila cambió, falta o tiene referencias no retiradas, todo se revierte. No aplica a permisos ni a registros anteriores. El rollback se probó con dobles, no sobre datos comerciales.

Los permisos comerciales siguieron una autorización separada. La operación acotada `node scripts/catalog/cli.cjs permissions ADMIN+SUPER_ADMIN` registró cuatro códigos de listings y ocho vínculos en una transacción idempotente. No ejecuta seeders. No volver a usar sin aprobación. No hay grants para otras cuentas o bases.
