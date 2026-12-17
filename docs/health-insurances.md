# Activar el catálogo de obras sociales y prepagas

En producción ya se aplicaron los cambios de base. No repitas los scripts al desplegar la interfaz.

En una base nueva, antes de aplicar las migraciones, completá y verificá el [backup de la base](database-backup.md). No ejecutes la migración hasta que la restauración de prueba pase. Después aplicá las cuatro migraciones antes de desplegar esta versión. La aplicación incluye el catálogo para buscar sin conexión. Supabase conserva los IDs permitidos y el vínculo de cada paciente.

La carga usa `normalize(..., NFD)` de PostgreSQL para aplicar el mismo criterio Unicode que el buscador. Requiere una base UTF-8, como documenta [PostgreSQL](https://www.postgresql.org/docs/14/functions-string.html).

## Preparar Supabase

1. Ejecutá `src/scripts/health-insurances-schema.sql` en el SQL Editor del proyecto. Agrega la tabla `health_insurances`, la columna `patients.health_insurance_id` y la columna `patients.health_insurance_original`. Conserva las políticas de acceso a pacientes.
2. Ejecutá `src/scripts/health-insurances-seed.sql`. Carga las opciones del catálogo y vincula los textos existentes que coinciden con una única identidad. Conserva `health_insurance` sin cambios y copia ese texto a `health_insurance_original` al asignar el ID.
3. Ejecutá una sola vez `src/scripts/health-insurances-codes.sql`. Guarda CSB, CONSU, CEQ y VF en `health_insurance_code` cuando aparecen solos o como última palabra en fichas sin vínculo. Solo vincula nombres revisados. Conserva el texto original y deja sin interpretar el significado del código.
4. Ejecutá una sola vez `src/scripts/health-insurances-secondary.sql`. Agrega una segunda cobertura opcional con su propio texto, ID, código e historial. No divide textos combinados ni decide qué cobertura tiene prioridad.
5. Consultá el resultado antes de desplegar:

```sql
SELECT count(*) FROM public.health_insurances;

SELECT health_insurance, count(*)
FROM public.patients
WHERE health_insurance_id IS NULL
  AND coalesce(health_insurance, '') <> ''
GROUP BY health_insurance
ORDER BY count(*) DESC;
```

La carga actual incluye 407 entidades y Particular. El segundo resultado muestra coberturas sin resolver. "OSEP" permanece sin vínculo porque identifica entidades de Mendoza y Catamarca. Los planes y los alias comerciales sirven para buscar; la asignación automática usa solamente nombres, razones sociales, siglas e IDs exactos y únicos.

Solo el esquema inicial y la carga del catálogo admiten una segunda ejecución. No eliminan entidades ni reemplazan IDs ya asignados. Los clientes autenticados pueden leer el catálogo y no pueden modificarlo.

## Verificar la aplicación

1. Abrí una ficha y buscá "I.O.M.A." o "Swiss Medical". Elegí una opción con el mouse o con las flechas y Enter.
2. Guardá la ficha y volvé a abrirla. La selección debe persistir.
3. Buscá "OSEP" y elegí la provincia. También podés conservar el texto sin seleccionar.
4. Ingresá una cobertura que no figure. Guardá y comprobá que el nombre permanezca.
5. Borrá la cobertura y guardá. La ficha debe quedar sin ID de cobertura, conservando el texto histórico en `health_insurance_original`.
6. Repetí un guardado sin conexión y sincronizá al reconectar. Si falta la migración en Supabase, la sincronización debe informar el error y conservar el cambio pendiente.

## Actualizar una base con la carga inicial de 405 opciones

Después de verificar el backup y aplicar la separación de códigos, `health-insurances-reviewed.sql` vincula las variantes históricas revisadas. Usalo solo para el lote aprobado. Verificá los conteos en una restauración antes de aplicarlo. No convierte las abreviaturas en reglas para futuros pacientes.

Para sumar las tres entidades a una base existente ejecutá `health-insurances-additions.sql`. Solo inserta en el catálogo. Las instalaciones nuevas ya incluyen estas opciones en la carga inicial. Volver a ejecutar la carga completa puede vincular pacientes adicionales.

El archivo `health-insurances-reviewed-additions.sql` corresponde únicamente a la segunda tanda histórica aprobada después de ampliar el catálogo. Comprueba la distribución de las 15 fichas y aborta si difiere. No lo ejecutes en instalaciones nuevas ni como parte de una actualización periódica.

El lote de siete correcciones aprobadas usa `health-insurances-reviewed-seven.sql` antes de agregar las columnas secundarias. Es una migración histórica exclusiva de ese lote.

Después de crear las columnas secundarias, `health-insurances-pairs.sql` separa únicamente las siete parejas revisadas en su orden original. Conserva el texto combinado, asigna los códigos intermedios a la primera cobertura y aborta si el lote no coincide. No corresponde a instalaciones nuevas.

El lote final de tres equivalencias revisadas está en `health-insurances-reviewed-three.sql`. La variante de Petroleros corresponde al [RNAS 1-1530-0](https://publico.sssalud.gob.ar/listado-rnos/ficha/115300). Las equivalencias históricas no habilitan coincidencias automáticas para nuevas fichas.

## Regenerar los archivos

Ejecutá `pnpm catalog:check` para descargar y validar la versión fijada y comparar los archivos generados. Ejecutá `pnpm catalog:import` para regenerar el JSON y el SQL de carga.

Para actualizar la fuente, revisá el nuevo archivo antes de cambiar el commit y el SHA-256 en `src/scripts/import-health-insurances.ts`. El importador valida el esquema y rechaza IDs duplicados o la eliminación de IDs históricos. No detecta un cambio de identidad detrás de un ID existente: revisá esas diferencias antes de publicar.

Aplicá los nuevos IDs en Supabase antes de desplegar un catálogo actualizado. Conservá las entidades históricas aunque desaparezcan de la fuente. Una ausencia no demuestra una baja.

La procedencia y los límites de la copia inicial están en [catalog-source.md](catalog-source.md).

## Ejecutar las pruebas

Ejecutá `pnpm test` para verificar el catálogo y el módulo de pacientes, y `pnpm typecheck` para validar los tipos. Las pruebas de sincronización usan IndexedDB en memoria y respuestas simuladas. Para validar el formulario en navegador, generá el build con la URL de prueba `https://patients.example.test` y una clave pública ficticia antes de ejecutar `pnpm test:e2e`.
