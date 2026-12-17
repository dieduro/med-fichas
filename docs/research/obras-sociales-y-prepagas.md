# Catálogo argentino de obras sociales y prepagas

Relevamiento inicial del 31 de octubre de 2026. La [procedencia de la copia implementada](../catalog-source.md) se documenta por separado.

## Conclusión

Es viable armar un catálogo propio utilizando los registros oficiales de la Superintendencia de Servicios de Salud (SSSalud) como fuente principal. Sin embargo, en esta consulta **no se pudo obtener ni contar una descarga completa**: los enlaces de consulta de SSSalud devolvieron HTTP 403 mediante navegación y una prueba con Python `urllib`. Existe evidencia de un exportador Excel en un listado indexado, pero no se verificó un archivo descargable ni una API pública del catálogo. No corresponde prometer una importación automática completa con estos resultados.

Para cubrir obras sociales provinciales hace falta una fuente complementaria. RNAS y RNEMP se solapan: no deben concatenarse como si fueran listas de entidades mutuamente excluyentes.

## Fuentes y acceso comprobado

| Fuente | URL | Evidencia y límite de acceso |
| --- | --- | --- |
| Entrada oficial a ambos registros | https://www.argentina.gob.ar/node/126119 | Página legible; enlaza RNAS, RNEMP y tipificación. Indica actualización junio de 2026. |
| Índice oficial RNAS | https://www.argentina.gob.ar/agentes-del-seguro-rnas | Página legible; enlaza lista general, categorías y listados según beneficiario. |
| Consulta RNAS heredada | https://www.sssalud.gob.ar/?page=os_inscriptas | Enlazada por el portal oficial; acceso directo 403. |
| Lista general RNAS | https://www.sssalud.gob.ar/?page=listRnosc&tipo=100 | URL obtenida siguiendo el enlace del índice oficial; acceso directo 403. |
| Agentes inciso i, que incluye entidades de medicina prepaga inscriptas como agentes | https://www.sssalud.gob.ar/?page=listRnosc&tipo=19 | Enlace oficial; acceso directo 403. No equivale al RNEMP completo. |
| Consulta RNEMP | https://www.sssalud.gob.ar/index.php?cat=consultas&page=bus_emp_padron | Enlazada por el portal oficial; acceso directo 403. No se pudo inspeccionar respuesta ni formulario actual. |
| Tipificación de prepagas | https://www.argentina.gob.ar/listado-de-tipificacion-de-entidades-de-medicina-prepaga | Enlace oficial; acceso directo 403. |
| Listado de monotributistas | https://www.sssalud.gob.ar/index.php?page=listRnosc&tipo=2 | Contenido visible en índice del buscador: botón «Exportar Listado a Excel» y tabla con RNAS, denominación, domicilio, localidad, teléfono, línea gratuita y habilitación de opciones. La apertura directa dio 403: ni exportación ni actualización verificadas. Es un subconjunto, no la lista general. |
| Catálogos de datos abiertos de SSSalud | https://www.argentina.gob.ar/sssalud/transparencia/datos-abiertos | Página legible; remite al portal nacional datos.gob.ar. En las búsquedas realizadas no se identificó un recurso específico CSV/JSON de RNAS + RNEMP. Esto no demuestra que no exista. |
| Obras sociales provinciales | https://www.cosspra.com.ar/nos/ | Página legible de COSSPRA, una institución civil que representa a las obras sociales provinciales; enumera jurisdicciones y siglas. Es una fuente institucional primaria complementaria, no un registro estatal ni una API. Validar cada denominación en el organismo provincial antes de incorporarla. |

Los errores de acceso describen esta sesión; no demuestran que el sitio esté caído para todos los usuarios. Los textos del buscador son evidencia parcial y pueden tener retraso respecto del sitio.

## Identificadores y alcance

- **RNOS pasó a llamarse RNAS** mediante la Resolución 232/2024. La norma preservó los números de inscripción existentes, sin perjuicio de posibles recodificaciones futuras. No son dos catálogos históricos independientes. Véase [Resolución 232/2024, considerandos y artículo 1](https://www.argentina.gob.ar/normativa/nacional/norma-397034/texto).
- **RNAS y RNEMP son registros diferentes**. La misma entidad de medicina prepaga puede estar inscripta en ambos; para solicitar la inscripción en RNAS, la resolución exige inscripción provisoria o definitiva en RNEMP. Por ello, almacenar ambos identificadores cuando existan, sin asumir que coinciden. La norma también solicita CUIT y denominación en la inscripción, pero esto no prueba que esos campos estén disponibles en la descarga pública. Véase [Resolución 232/2024, artículos 2–4 y anexo I](https://www.argentina.gob.ar/normativa/nacional/norma-397034/texto).
- Conservar códigos como texto, incluyendo ceros iniciales y representación original con guiones. El listado indexado de [monotributistas](https://www.sssalud.gob.ar/index.php?page=listRnosc&tipo=2) muestra, por ejemplo, `0-0210-5`; el [Boletín Oficial, Resolución 1823/2026](https://www.boletinoficial.gob.ar/detalleAviso/primera/348651/20261007?busqueda=1) publica un RNEMP provisorio con formato `6-1752-3`. No se comprobó un algoritmo de normalización o dígito verificador.
- El [índice oficial RNAS](https://www.argentina.gob.ar/agentes-del-seguro-rnas) describe obras sociales nacionales y otros agentes del Sistema Nacional del Seguro de Salud. No justifica afirmar que incluye todas las coberturas provinciales, programas, marcas comerciales y planes que puede declarar un paciente.
- [COSSPRA](https://www.cosspra.com.ar/nos/) sirve para detectar nombres y siglas provinciales como IOMA, APROSS e IPROSS. La sigla OSEP aparece en Mendoza y Catamarca: provincia y razón social son necesarias para desambiguar.
- El [PUCO de SISA](https://sisa.msal.gov.ar/sisadoc/docs/0204/puco_intro.jsp) es una consulta nominal por documento sobre cobertura de personas y documenta un servicio web con esa finalidad. No se verificó como descarga pública de catálogo de entidades; no hace falta consultar pacientes para construir este selector.

## Vigencia y bajas

Un catálogo no debería interpretar «inscripción provisoria», «definitiva», «habilitada para opciones» y «entidad activa» como equivalentes. El listado indexado muestra habilitación de opciones; no se pudo verificar que publique un campo general de vigencia.

La [Resolución 1823/2026, publicada el 7 de octubre de 2026](https://www.boletinoficial.gob.ar/detalleAviso/primera/348651/20261007?busqueda=1) rechaza una inscripción definitiva y da de baja la inscripción provisoria de una entidad en RNEMP. Es una prueba concreta de que una lista histórica puede contener entidades dadas de baja. La baja citada es de RNEMP: no implica por sí sola baja en RNAS ni desaparición de la persona jurídica.

Los [edictos de inicio de procedimientos de baja](https://www.boletinoficial.gob.ar/pdf/aviso/primera/314547/20251024) permiten presentar documentación y descargos. Un inicio de trámite no debe convertirse automáticamente en baja definitiva. La vigencia necesita respaldo del registro o acto administrativo correspondiente y fecha de verificación.

## Formatos, actualización y licencia

No se confirmó una API pública documentada, un endpoint JSON ni una descarga CSV general de estos registros. El botón Excel visible en el listado indexado justifica probar una exportación oficial desde un navegador con acceso; no autoriza a inventar su URL ni a asumir que también exporta RNEMP.

La página de [datos abiertos de SSSalud](https://www.argentina.gob.ar/sssalud/transparencia/datos-abiertos) promueve la reutilización y remite a datos.gob.ar, pero **no se verificó una licencia específica de los recursos RNAS/RNEMP**. No atribuirles una licencia Creative Commons u otra sin revisar los metadatos o términos aplicables al recurso que efectivamente se obtenga.

Tampoco se verificó fecha de actualización del conjunto completo, frecuencia operativa efectiva ni cantidad actual de registros. Fechas de actualización de páginas institucionales no equivalen a actualización del catálogo.

## Propuesta para MediFichas

Estas son recomendaciones de diseño, no capacidades comprobadas de los registros:

1. Obtener primero una exportación oficial revisable de RNAS y RNEMP. Registrar fuente, fecha de obtención, campos disponibles y cantidad realmente importada. Ante la falta de descarga pública, solicitar a SSSalud un conjunto reutilizable o su vía de acceso.
2. Crear un catálogo local con identificador interno, denominación oficial, nombre visible, alias, provincia cuando corresponda, identificadores RNAS/RNEMP y CUIT si están disponibles, procedencia y fecha de verificación. Una entidad puede tener varios registros y marcas.
3. Ofrecer búsqueda por nombre o sigla y selección con autocompletado. Preservar una salida de texto libre para coberturas ausentes y registros históricos, además de «Sin cobertura / Particular» si resulta útil al flujo clínico.
4. Revisar coincidencias de CUIT y documentación al cruzar registros; no fusionar solamente por parecido de nombres. Conservar nombres originales y alias para búsqueda.
5. Actualizar el catálogo mediante importaciones revisables. Conservar entidades históricas referenciadas por pacientes; una ausencia en una actualización no prueba una baja.
