# Respaldar la base antes de normalizar coberturas

Guardá las copias fuera del repositorio y verificá la restauración antes de aplicar cambios.

## Crear la copia

1. Obtené la conexión PostgreSQL del proyecto desde **Connect** en Supabase. Usá la conexión directa o el Session pooler.
2. Prepará un directorio nuevo fuera del repositorio, con permisos de acceso exclusivos para tu usuario. No reutilices ni sobrescribas un backup anterior.
3. Exportá los roles, el esquema y los datos con Supabase CLI y Docker, siguiendo la [guía oficial de backup y restauración](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore). La exportación sin `--data-only` no contiene las filas.

Las tres operaciones requeridas son:

```text
supabase db dump --db-url <conexión privada> --role-only --file <directorio>/roles.sql
supabase db dump --db-url <conexión privada> --file <directorio>/schema.sql
supabase db dump --db-url <conexión privada> --data-only --use-copy --file <directorio>/data.sql
```

No pegues la conexión real en el chat ni la guardes en el repositorio. Leela desde un archivo privado y evitá registrar credenciales o contenido del dump.

Durante la exportación y la verificación, coordiná una ventana sin escrituras ni cambios de esquema para que los conteos del origen y la copia sean comparables. Los tres comandos son exportaciones separadas, no una única transacción compartida.

## Verificar el backup

1. Confirmá que las tres exportaciones terminaron sin errores y que los tres archivos existen. No marques el backup como completo si falló una exportación.
2. Generá un archivo de sumas SHA-256. Registrá la fecha UTC, el proyecto de origen y la versión de Supabase CLI, sin contraseñas.
3. Restaurá los archivos en un proyecto Supabase nuevo y separado del origen, con las extensiones compatibles. Seguí la guía oficial para roles, esquema, datos y particularidades del proyecto. No uses la base original como destino de la prueba.
4. Confirmá que la restauración terminó sin errores y compará el número de pacientes y las demás tablas de la aplicación con el origen. Verificá que se conservaron los valores de `health_insurance`, las políticas RLS y las restricciones del esquema.
5. Registrá el destino de prueba y el resultado. Las sumas SHA-256 comprueban integridad de archivos; no reemplazan la prueba de restauración.

Los archivos subidos a Supabase Storage no forman parte de estos dumps de base de datos. Si el proyecto los usa, requieren una copia adicional. Los ajustes de Auth, las funciones desplegadas y los cambios propios en esquemas administrados también requieren revisar las instrucciones de la guía oficial.

## Habilitar la migración

Continuá con [la migración de coberturas](health-insurances.md) únicamente cuando existan los archivos del backup, sus sumas y una restauración de prueba exitosa. Conservá la copia después de migrar.

Una recuperación sobre la base original puede sobrescribir datos posteriores al backup. Antes de ejecutarla, corresponde mostrar el banner de acciones destructivas del usuario, detallar qué se reemplazará y esperar su autorización explícita.

## Reversión selectiva de las coberturas históricas

Si el problema es la interfaz, priorizá volver a la versión anterior de la aplicación y conservar el esquema. Mientras tanto, evitá editar coberturas desde clientes viejos porque pueden dejar los IDs desactualizados. Coordiná la sincronización de las ediciones pendientes antes de revertir datos.

El [script de reversión](../src/scripts/health-insurances-rollback.sql) corresponde exclusivamente al lote histórico de diciembre de 2026. Requiere el archivo privado `insurance-cohort.sha256` guardado junto al respaldo posterior a las migraciones. Contiene una huella SHA-256 por ficha calculada sobre la fila JSONB completa en UTC, tras reproducir la última migración sobre su copia previa. No regeneres esas huellas desde la base actual. Las filas nuevas o modificadas quedan excluidas. Esto incluye cambios en campos ajenos a la cobertura.

Desde el directorio privado del respaldo, con la conexión PostgreSQL configurada mediante variables de entorno y el destino verificado, comprobá las sumas y ejecutá la simulación con psql. La variable `SCRIPT` debe apuntar a la ruta absoluta del SQL.

```sh
shasum -a 256 -c SHA256SUMS
psql -X -f "$SCRIPT"
```

La simulación termina en ROLLBACK y muestra las cantidades elegibles y omitidas. Revisá los resultados, prepará un respaldo nuevo, ensayá en una restauración aislada y solicitá autorización explícita antes de cualquier cambio productivo. Solo en ese caso se habilita la escritura con `psql -X -v apply=true -v expected="$ELEGIBLES" -f "$SCRIPT"`, donde ELEGIBLES es el conteo revisado. Un conteo distinto o cero aborta la operación.

La reversión quita el ID y código principales y la segunda cobertura estructurada con su ID. Conserva la cadena original combinada, los campos de texto histórico, las columnas y el catálogo. Comprueba los pacientes y las notas clínicas antes de confirmar la transacción. No revierte ediciones manuales posteriores ni bloquea futuras normalizaciones por parte de la aplicación.
