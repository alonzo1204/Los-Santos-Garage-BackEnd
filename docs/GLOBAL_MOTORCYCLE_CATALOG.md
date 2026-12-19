# Catálogo internacional · corte del 19 de diciembre de 2026

El [informe](CATALOG_COVERAGE_REPORT.md) distingue la lectura de desarrollo y la proyección. Las 318 marcas del suplemento se solapan con la base. El número de etiquetas no mide familias comerciales únicas. Existen códigos de registro, acabados incluidos en nombres comerciales y denominaciones regionales pendientes de conciliación. El núcleo técnico es neerlandés. No atribuir a Perú los acabados de otros mercados.

## Evidencia y límites

- [RDW vehículos](https://opendata.rdw.nl/d/m9d7-ebf2), [denominación y tipo del fabricante](https://opendata.rdw.nl/d/x5v3-sewk) y [energía](https://opendata.rdw.nl/d/gr7t-qfnb). El [catálogo de metadatos](https://api.eu.socrata.com/api/catalog/v1?domains=opendata.rdw.nl) identifica estos recursos como dominio público. El adaptador pide agregados sin placas. Exige primera admisión coincidente con la primera inscripción NL y homologación 2002/24 o 168/2013. Incluye Motorfiets y una selección L1 de marcas de motos y ciclomotores para reducir bicicletas asistidas. Se consultó también el recurso de motores en la exploración, sin trasladar campos no corroborados.
- Confianza alta en la existencia del registro. Confianza limitada en su equivalencia comercial. Una generación NL agrupa el código técnico de tipo por denominación y marca. El tipo se contrasta con TGK cuando existe y se recupera de TGK solo si es único cuando falta. No implica un rediseño confirmado. Los extremos de primeras matriculaciones delimitan observaciones, pueden existir huecos. Nunca interpretar como lanzamiento, fin de fabricación o vigencia.
- Las variantes NL requieren variante y ejecución reales, cruce exacto por homologación completa y ambos códigos, y energía inequívoca. B corresponde a gasolina y E a electricidad. Se agrupan extensiones sin duplicar la versión. No se infieren cilindrada, ABS, segmento ni aplicaciones. Si el tipo no queda respaldado se conserva solo el modelo. Los registros históricos agregados 1990–2016 exigen tres observaciones y solo aportan denominaciones.
- [vPIC](https://vpic.nhtsa.dot.gov/api/) complementa los 374 nombres de MY2025. Se contrastó MY2024 Kawasaki, filtrando Make_ID 510, tipo Motorcycle y familias de dos ruedas. La consulta por makeid para ese endpoint devolvió 404. Se usó la ruta por nombre y se verificó el ID de respuesta. Wikidata se evaluó para descubrimiento, sin usarla para acreditar tipos.
- [Fichas regionales](../data/catalog/regions.json) recoge nombres puntuales con URL y mercado, entre ellos Ronco en Perú, Italika en México, AKT en Colombia y Ecuador, Motomel en Argentina, Dafra en Brasil y CFMOTO en China. No se verificó exclusividad china ni se deducen origen histórico, propietario o fábrica. Cobertura desigual fuera de NL. Pendientes de ampliación los mercados nacionales y las marcas históricas sin documentación técnica.
- [Kawasaki US](https://www.kawasaki.com/en-us/shop/vehicle-accessories/none/999942003234/seat-cowl-passion-red234) documenta el colín 99994-2003-234 para Ninja 500 estándar 2025, ABS 2024–25 y SE ABS 2025. KRT no está diferenciada en la jerarquía US. No extrapolar a EX500G NL. Los demás productos nuevos son configuraciones de demostración. Precios, disponibilidad e ilustraciones son simulados.

## Actualización reproducible

Desde la raíz principal con Node 24. La importación usa archivos revisados y funciona sin llamar a proveedores externos.

```powershell
node scripts/catalog/fetch.cjs
node scripts/catalog/global.cjs
npm.cmd run catalog:validate
npm.cmd run catalog:report
npm.cmd run catalog:backup
npm.cmd run catalog:plan
node scripts/catalog/cli.cjs coverage
```

[Adquisición](../scripts/catalog/fetch.cjs) secuencial con pausas, reintentos acotados y caché por página. Para otro corte conservar la caché anterior fuera del repositorio, empezar una nueva y revisar fechas y cambios antes de aceptar el conjunto. El proveedor puede cambiar entre páginas. El [normalizador](../scripts/catalog/global.cjs) guarda exclusiones locales en .catalog-cache/review.json. El [manifiesto](../data/catalog/global/manifest.json) relaciona lotes, fechas, URLs, cantidades y SHA-256 de JSON por marca con LF. Los códigos de homologación se conservan por variante. Las exclusiones son eventos y no modelos únicos. Se apartaron 4664 agregados L1 por alcance, 2190 históricos escasos, 1417 etiquetas, 509 tipos y 2324 casos de variante o energía. No rellenar artificialmente la diferencia hasta 10 000 variantes.

La clave normalizada ignora mayúsculas, acentos y separadores. Revisar alias y nombres con puntuación significativa antes de cada ampliación. El importador preserva filas existentes, incluso ante ampliación de intervalos. Esas correcciones requieren revisión separada. Comparar el plan y solicitar una aprobación consolidada. Detenerse por conflictos, cambio del plan, respaldo vencido o manifiesto pendiente. Tras autorización del plan vigente, sustituir el marcador por la huella que genera el CLI en la consola local.

```powershell
npm.cmd run catalog:import:all -- <huella-del-plan-aprobado>
npm.cmd run catalog:report
npm.cmd run catalog:plan
node scripts/catalog/cli.cjs coverage
npm.cmd run catalog:smoke -- global
```

Comprobar cero nuevas altas y cero conflictos en la segunda planificación. El [CLI](../scripts/catalog/cli.cjs) valida destino, sesión y propietario, bloquea relaciones en transacción serializable, inserta lotes parametrizados de hasta 300 filas y comprueba revisiones anteriores y repetición antes de confirmar. Conservar el manifiesto privado y el respaldo. Ver [recuperación selectiva](CATALOG_DATA_IMPORT.md). Nunca cargar en integración ni en producción.
