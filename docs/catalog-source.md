# Procedencia del catálogo de coberturas

La copia inicial contiene 404 entidades y una opción Particular. Se obtuvo el 31 de octubre de 2026 del [dataset de MediFlow](https://github.com/EugenioParigini/obras-sociales-argentina-db), publicado por EugenioParigini bajo licencia MIT según su README. Se conserva el aviso de origen en este documento.

- Commit fijado: `5bfb61c8e93fb0de53afd88e2255063e8a228dc0`.
- [Archivo de origen](https://raw.githubusercontent.com/EugenioParigini/obras-sociales-argentina-db/5bfb61c8e93fb0de53afd88e2255063e8a228dc0/obras-sociales-argentina.json).
- SHA-256 del archivo original: `e6b6747c20165c0592304b88fc4621fa873eb1da49fd14ed2808d70312975406`.
- [Declaración de licencia y descripción del dataset](https://github.com/EugenioParigini/obras-sociales-argentina-db/blob/5bfb61c8e93fb0de53afd88e2255063e8a228dc0/README.md).

Es una recopilación comunitaria. Los endpoints oficiales devolvieron errores de acceso durante la investigación. No se cotejó cada registro con la fuente oficial ni se certifica completitud, vigencia operativa o cobertura territorial.

Cada entrada de `src/lib/health-insurances/catalog.json` conserva su URL institucional, tipo de fuente y fecha de verificación declarada por el autor. Esa fecha no representa una verificación independiente de Med-Fichas. El importador conserva los IDs publicados y los códigos RNAS como texto. Convierte a texto los RNEMP numéricos de la copia, sin agregar ceros ni calcular dígitos.

Las marcas comerciales pueden compartir una razón social o código RNAS. Se conservan como opciones diferenciadas del directorio. No se fusionan por nombre parecido ni por compartir código. Los códigos RNAS y RNEMP no son la clave del catálogo.

El README de la versión fijada declara licencia MIT, pero no incluye un archivo LICENSE con un aviso de copyright adicional. Esta nota conserva la atribución y esa declaración tal como están publicadas. No atribuye una licencia a los registros estatales originales.

Las fuentes oficiales de referencia y las limitaciones de acceso están en [la investigación](research/obras-sociales-y-prepagas.md).

## Ampliación del 17 de diciembre de 2026

El importador valida y agrega las tres entradas de `supplement.json` después de comprobar el hash de la copia comunitaria. Cada entrada incluye su fuente y fecha de revisión local. Las fuentes acreditan la identidad de la entidad. No se infieren números de registro ni vigencia de un plan.

Los nombres comerciales de [DoctoRed](https://www.doctored.com.ar/_files/ugd/ebb200_c9506c37fb904dc0ad11448237fa8d00.pdf) y del [Hospital Italiano de Buenos Aires](https://www.hospitalitaliano.org.ar/multimedia/archivos/noticias_archivos/6/Contratos_de_adhesion/6_Modelofinal_ContratoReglamentoPlanVita.docx.pdf) permiten buscar las entradas existentes de ROI SA y de la Sociedad Italiana de Beneficencia. [OSEPJANA](https://osepjana.ar/contactos/) comparte el registro 0-0220-4 con OSEPJ. [TV Salud](https://publico.sssalud.gob.ar/listado-rnos/ficha/120900) corresponde a OSPTV. Los alias solo ayudan a buscar.
