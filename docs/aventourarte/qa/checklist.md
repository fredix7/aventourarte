# Control de calidad de AvenTourArte

## Objetivo

Documentar la primera especificación oficial de QA, basada únicamente en reglas ACTIVE aprobadas. Las decisiones PENDING no son criterios obligatorios. La implementación y operación no acreditadas siguen PENDING; una ampliación documental no amplía automáticamente el código existente.

Esta especificación conserva el alcance de cada regla: no extiende automáticamente las reglas españolas a guías internacionales ni convierte la revisión en autorización para modificar contenido fuera del alcance solicitado.

## ACTIVE — Especificación oficial de QA

Decisión [QA-002](../decisions/decision-log.md), vigente desde el 2026-10-05.

### Reglas de referencia

- [Restricciones de proceso (PROC-001)](../../../AGENTS.md).
- [Estructura de guía (EDIT-003)](../rules/guide-structure.md).
- [Qué visitar (EDIT-005)](../rules/que-visitar.md).
- [Mapas, web y reservas (EDIT-004)](../rules/maps-web-reservas.md).
- [Imágenes y Cloudinary (EDIT-006)](../rules/imagenes-cloudinary.md).
- [Gastronomía (EDIT-007)](../rules/gastronomia.md).
- [Dónde comer (EDIT-008)](../rules/donde-comer.md).
- [Estilo editorial (EDIT-009)](../rules/estilo-editorial.md).
- [Cultura y Vida Local (EDIT-010)](../rules/cultura-vida-local.md).
- [Fiestas en destinos de España (EDIT-011)](../rules/fiestas.md).
- [Investigación (RES-002)](../rules/investigacion.md).

### Niveles de gravedad ACTIVE

Se establecen estos cuatro niveles:

#### BLOCKER

Problema que impide considerar una guía apta para publicación o aprobación.

Ejemplos conceptuales:

- información inventada;
- referencias internas de IA/auditoría publicadas de forma evidente;
- estructura fundamental incompatible con una regla ACTIVE;
- dato práctico que apunta claramente al lugar equivocado;
- experiencia personal inventada;
- contradicción factual grave conocida.

#### ERROR

Incumplimiento claro de una regla ACTIVE que debe corregirse antes de dar por terminada la revisión.

#### WARNING

Situación que no demuestra por sí misma un incumplimiento, pero necesita revisión humana.

Ejemplos:

- posible placeholder;
- información que puede estar desactualizada;
- relación gastronómica dudosa;
- dato cambiante que necesita nueva comprobación;
- posible duplicación entre secciones.

#### INFO

Observación útil que no requiere necesariamente cambios.

### Principio de aprobación

Una guía NO puede considerarse aprobada si contiene:

- uno o más BLOCKER;
- uno o más ERROR.

Puede existir una guía técnicamente utilizable con WARNING, pero no deben ignorarse:
deben revisarse y justificarse antes de declarar cerrada una revisión editorial.

INFO no bloquea.

La forma futura de registrar aprobaciones, responsables y excepciones permanece PENDING.

### Alcance del QA

La checklist debe revisar como mínimo las siguientes categorías.

### 1. Restricciones de proceso

Comprobar:

- que no se haya modificado contenido fuera del alcance solicitado;
- que no se haya eliminado contenido sin autorización;
- que decisiones PENDING no se hayan utilizado como reglas oficiales;
- que una estructura histórica no se haya convertido automáticamente en norma;
- que no se haya inventado información.

La comprobación completa de alcance puede requerir revisión manual.

### 2. Estructura general — guías municipales españolas

Según [Estructura de guía](../rules/guide-structure.md), comprobar el orden ACTIVE:

1. Historia
2. Geografía y Clima
3. Qué visitar en…
4. Gastronomía
5. Dónde comer en…
6. Cultura y Vida Local
7. Fiestas y Festivos Principales

Comprobar también:

- `descripcion` pertenece a la raíz;
- `infoGeneral`, cuando exista, pertenece a la raíz;
- no considerar estas reglas automáticamente aplicables a internacionales.

Un orden incorrecto en una guía nueva o explícitamente revisada es ERROR.

### 3. Qué visitar

Para fichas estándar municipales españolas comprobar:

Colección estándar:

- `lugares`.

Orden canónico cuando existan los campos:

1. `nombre`
2. `tiposPlan`
3. `descripcion`
4. `foto` o `fotos`
5. `horario`
6. `precio`
7. `direccion`
8. `maps`
9. `telefono`
10. `web`
11. `reserva`

Comprobar:

- `tiposPlan` declarado explícitamente;
- ausencia de lenguaje interno en nombre/descripción;
- no inventar horario o precio;
- gratuidad tratada según las reglas ACTIVE;
- datos prácticos sujetos a [Mapas, web y reservas](../rules/maps-web-reservas.md);
- imagen sujeta a [Imágenes y Cloudinary](../rules/imagenes-cloudinary.md).

No exigir campos que las reglas todavía consideran opcionales o PENDING.

Casos de subsecciones, itinerarios, acceso, duración, etc. deben marcarse para revisión según corresponda, no considerarse automáticamente ERROR.

### 4. Maps y dirección

Comprobar:

- el campo preferente es `maps`;
- `mapaUrl` puede existir históricamente pero no es el formato preferido para contenido nuevo;
- Maps corresponde al lugar exacto;
- dirección y Maps corresponden a la misma entidad;
- no se utiliza una búsqueda genérica cuando existe y se ha identificado una ficha específica;
- no se utiliza una ruta de navegación como sustituto de ficha;
- no hay coordenadas o URLs inventadas.

El fallback técnico del visor NO cuenta como Maps editorialmente verificado.

Un enlace que lleva claramente a otro lugar es al menos ERROR y puede ser BLOCKER si induce de forma grave al viajero.

### 5. Teléfono, web y reserva

Comprobar:

- teléfono verificado cuando se publique;
- `web` representa canal oficial según las reglas ACTIVE;
- `web` y `reserva` no se confunden;
- reserva apunta al sistema oficial/directo cuando exista;
- no se utiliza un agregador si existe canal oficial directo;
- ningún dato práctico se ha inventado.

Casos sin canal oficial o con reserva únicamente por email/teléfono siguen sujetos a decisiones PENDING y no deben considerarse ERROR automáticamente.

### 6. Imágenes y Cloudinary

Comprobar:

- `foto` = imagen única;
- `fotos` = galería;
- referencias Cloudinary usan `cld:`;
- no existen identificadores inventados;
- la imagen corresponde realmente a la ficha;
- las imágenes duplicadas intencionadamente en una galería deben señalarse;
- portada/bandera reutilizada como sustitución debe tratarse como posible placeholder;
- tener referencia de imagen no equivale automáticamente a tener cobertura fotográfica definitiva.

No exigir todavía criterios PENDING como derechos, atribución o alt text.

### 7. Política de imágenes por sección

Comprobar:

#### Qué visitar
Las imágenes están admitidas según sus reglas.

#### Gastronomía
Las imágenes están admitidas según sus reglas.

#### Dónde comer
`foto` y `fotos` están PROHIBIDOS.

Su presencia es ERROR.

Su ausencia NO es error, warning ni falta de cobertura.

#### Cultura y Vida Local
Las imágenes son excepcionales y no obligatorias.

Su ausencia NO es problema.

Una imagen presente debe tener justificación editorial y cumplir [Imágenes y Cloudinary](../rules/imagenes-cloudinary.md).

#### Fiestas y Festivos Principales — destinos de España
`foto` y `fotos` están PROHIBIDOS.

Su presencia es ERROR.

Su ausencia NO es error, warning ni falta de cobertura.

### 8. Gastronomía — vinculación con el destino

Comprobar:

- que los platos/productos tengan vinculación suficiente con el destino;
- evitar listas genéricas repetidas de gastronomía regional;
- que no se haya añadido un plato únicamente porque aparece en la carta de un restaurante;
- temporada indicada cuando sea relevante;
- no inventar receta, ingrediente, temporada o relación local.

Una vinculación dudosa debe ser WARNING para revisión humana, no eliminación automática.

### 9. perfilAlimentario

Para fichas gastronómicas nuevas o explícitamente revisadas:

`perfilAlimentario` es obligatorio.

Debe utilizar:

- `dieta`
- `alcohol`
- `cerdo`

Comprobar que se utilizan los valores existentes del proyecto y que la certeza es prudente.

No aceptar afirmaciones absolutas sin base suficiente.

Ausencia de `perfilAlimentario` en una ficha nueva/revisada es ERROR.

No marques automáticamente como ERROR todas las fichas históricas fuera del alcance.

### 10. Alérgenos

Toda ficha gastronómica debe poder resolver conceptualmente su perfil de alérgenos.

Comprobar:

- `status`;
- `contains`;
- `possible`;

según el sistema vigente.

No exigir todavía que se almacene inline en cada guía.

Comprobar que no se afirma `contains` sin respaldo suficiente.

La implementación técnica definitiva sigue PENDING.

### 11. Dónde comer

Comprobar:

- establecimiento relevante para la guía;
- relación coherente con Gastronomía cuando corresponda;
- no introducir establecimientos solo por cantidad;
- no duplicar establecimientos equivalentes sin motivo;
- establecimiento no confirmado como cerrado definitivamente;
- datos prácticos según reglas comunes.

Cuando existan bloques editoriales, comprobar este orden:

1. 🍴 Qué pedir sí o sí:
2. 🧭 Experiencia viajera:
3. 💡 Consejo AvenTourArte:

No exigir que los tres existan.

Si existen, comprobar:

#### Qué pedir sí o sí

- recomendaciones en líneas independientes con `-`;
- no inventadas;
- asociadas realmente al establecimiento.

#### Experiencia viajera

- aporta utilidad;
- no inventa una experiencia personal;
- no es publicidad vacía.

#### Consejo AvenTourArte

- aporta una recomendación práctica;
- no contiene notas internas.

### 12. Cultura y Vida Local

Comprobar:

- contenido relacionado con identidad viva del destino;
- no duplicar Historia, Qué visitar, Gastronomía, Dónde comer o Fiestas;
- forma estándar municipal `titulo + contenido`;
- `lugares` solo cuando exista justificación editorial;
- ausencia de tópicos regionales genéricos sin relación suficiente con el destino;
- imágenes únicamente de forma excepcional.

Los criterios exactos de uso de `lugares` siguen PENDING, por lo que su presencia no debe producir ERROR automáticamente.

### 13. Fiestas y Festivos Principales — España

Comprobar:

- colección estándar `lugares`;
- orden cuando los campos estén presentes:
  `nombre → descripcion → fecha → precio`;

- evento con relación suficiente con el destino;
- no convertir la sección en agenda exhaustiva;
- no dejar una fecha concreta antigua como si fuera permanente;
- datos de ediciones concretas verificados cuando entren en revisión;
- no inventar fecha o precio;
- sin `foto` ni `fotos`;
- Maps, dirección, teléfono, web y reserva NO son campos estándar.

No considerar automáticamente error la ausencia de `precio`.

### 14. Lenguaje editorial

Esta categoría comprueba explícitamente la presencia de lenguaje interno.

Marcar como ERROR, y como BLOCKER cuando sea especialmente grave o extenso, contenido publicado que revele procesos internos.

Buscar conceptualmente expresiones como:

- «según las fuentes consultadas»
- «según nuestra investigación»
- «tras nuestra investigación»
- «no se ha podido verificar»
- «no se ha podido confirmar»
- «pendiente de verificar»
- «pendiente de comprobar»
- «requiere revisión»
- «durante la auditoría»
- «la auditoría indica»
- «nivel de confianza»
- «el agente ha determinado»
- «Codex»
- «ChatGPT»
- «QA»
- «prompt»

No utilizar una mera búsqueda literal como única prueba:
el contexto importa.

Por ejemplo:
«Los horarios pueden variar según la temporada»
es lenguaje viajero válido.

### 15. Experiencia personal inventada

Marcar como BLOCKER cuando una guía afirme o insinúe una experiencia propia inexistente.

Revisar expresiones como:

- «cuando estuvimos allí»
- «cuando lo probamos»
- «nos encantó»
- «en nuestra visita»
- «comprobamos personalmente»

solo serán válidas si existe procedencia EXPERIENCIA_PROPIA documentada.

La implementación técnica de esa procedencia sigue PENDING, por lo que inicialmente requerirá revisión manual.

### 16. Lenguaje promocional vacío

Detectar expresiones genéricas como:

- «una experiencia única»
- «una joya escondida»
- «un lugar mágico»
- «una explosión de sabores»
- «te transportará en el tiempo»
- «el mejor restaurante»
- «una experiencia inolvidable»

No marcar automáticamente por coincidencia literal.

Marcar WARNING o ERROR según contexto cuando el texto sea promoción vacía sin información concreta.

### 17. Investigación y respaldo factual

Comprobar conceptualmente:

- fuente adecuada;
- prioridad de fuente oficial;
- actualidad en datos cambiantes;
- contradicciones resueltas o señaladas;
- separación entre notas internas y publicación;
- no convertir PENDIENTE_VERIFICACION en dato confirmado;
- no convertir PENDIENTE_VISITA en experiencia propia.

La evidencia técnica todavía no tiene esquema definitivo, por lo que parte de este QA será manual.

### 18. Datos cambiantes

Marcar para comprobación cuando entren en alcance:

- horarios;
- precios;
- teléfonos;
- URLs;
- reservas;
- cierres;
- restauraciones;
- disponibilidad;
- gratuidades;
- eventos;
- cartas;
- platos disponibles;
- fechas;
- estado operativo.

No definir todavía ventanas concretas de caducidad.

### 19. Coherencia entre secciones

Comprobar:

- Gastronomía y Dónde comer coherentes pero no dependientes de forma artificial;
- Cultura no duplica fichas completas de Fiestas o Qué visitar;
- fiestas no se convierten en Cultura duplicada;
- mismo elemento no duplicado innecesariamente;
- cada sección trata el aspecto que le corresponde.

La posible duplicación dudosa debe empezar como WARNING.

### 20. Coherencia código/documentación

Una guía puede funcionar técnicamente y aun incumplir reglas editoriales.

El QA debe distinguir:

- válido técnicamente;
- válido editorialmente.

El funcionamiento del visor, un fallback o la ausencia de error TypeScript NO implica aprobación editorial.

### Comprobaciones automáticas vs manuales

Los controles se clasifican conceptualmente en:

#### Candidatos a automatización
Por ejemplo:

- orden de secciones;
- presencia/ausencia de propiedades;
- orden de propiedades;
- `foto` prohibida en Dónde comer;
- `foto` prohibida en Fiestas españolas;
- `perfilAlimentario` presente en fichas nuevas/revisadas;
- sintaxis básica de URLs;
- referencias `cld:`;
- términos sospechosos de lenguaje interno;
- duplicados estructurales.

#### Revisión humana/agente
Por ejemplo:

- correspondencia real de Maps;
- vinculación gastronómica;
- exactitud factual;
- actualidad;
- calidad de una fuente;
- experiencia viajera;
- publicidad vacía;
- adecuación de un Consejo AvenTourArte;
- imagen realmente correspondiente;
- contradicciones entre fuentes.

Esta especificación no implementa ninguna de estas comprobaciones.

### Resultado de QA

El resultado conceptual puede resumirse como:

- BLOCKER: n
- ERROR: n
- WARNING: n
- INFO: n

y una conclusión:

- RECHAZADA: existe BLOCKER.
- REQUIERE_CORRECCIONES: no hay BLOCKER pero existen ERROR.
- LISTA_CON_AVISOS: no hay BLOCKER ni ERROR, pero existen WARNING.
- APROBADA: no hay BLOCKER, ERROR ni WARNING relevantes pendientes.

Esta especificación no crea interfaces ni código para representar este resultado.

La futura política sobre si una guía con warnings puede considerarse formalmente aprobada permanece PENDING; por ahora `LISTA_CON_AVISOS` debe distinguirse de `APROBADA`.

## ACTIVE — Cobertura pública y responsabilidades

Decisión QA-003, aprobada el 2026-12-06 mediante el paso 173D. Amplía la especificación QA-002 sin modificar severities, resultados de Factory ni capacidades implementadas. Las reglas editoriales se mantienen en sus documentos: [estilo](../rules/estilo-editorial.md), [visitas](../rules/que-visitar.md), [gastronomía](../rules/gastronomia.md), [establecimientos](../rules/donde-comer.md), [cultura](../rules/cultura-vida-local.md), [investigación](../rules/investigacion.md), [eventos](../rules/fiestas.md), [canales](../rules/maps-web-reservas.md) e [imágenes](../rules/imagenes-cloudinary.md).

Registrar por aparición pública su ruta u origen, contexto, comprobaciones aplicables, evidencia y cobertura efectiva. No limitar la revisión a `descripcion`. El siguiente inventario es de superficies que deben contemplarse, no un schema nuevo ni prueba de que todos esos campos existan en este HEAD:

| Superficie pública | Campos o elementos | Comprobaciones y responsabilidad |
| --- | --- | --- |
| Presentación y texto editorial | `nombre`, `titulo`, `descripcion`, `contenido`, `dia`, nombre de `guiaRelacionada` | Lenguaje, proporcionalidad, contexto histórico/patrimonial, repeticiones y coherencia: evaluación semántica; hechos: investigación factual. |
| Información general | `infoGeneral.idioma`, `moneda`, `hora`, `internet`, `electricidad`, `pasaporte`, `visado`, `vacunas` y cualquier ampliación realmente renderizada | Claridad, temporalidad y soporte factual. Un campo almacenado pero invisible no se declara revisado públicamente. |
| Fichas y secundarios | `lugares`, `platos`, `subsecciones`, `itinerario[].zonas`, `puntosPracticos` y estructuras realmente renderizadas | Recorrido por cada aparición y su contexto; estructura determinista, contenido semántico y factual. No omitir secundarios ni confundir una repetición legítima en dos contextos. |
| Datos prácticos | `horario`, `precio`, `precioOrientativo`, `fecha`, `acceso`, `direccion` | Sintaxis/tipos cuando exista contrato; condiciones, espacio, gratuidad y vigencia mediante investigación y revisión semántica. |
| Contactos y acciones | `telefono`, etiquetas/notas, `web`, `reserva`, `maps`, `mapaUrl`, `tipoReserva`, nombre/path de guía relacionada | Sintaxis e integridad deterministas; entidad, sede, canal, modalidad y correspondencia etiqueta/destino requieren evidencia. |
| Alimentación | `perfilAlimentario`, alérgenos, variantes, etiquetas y estados derivados del resolver | Estructura e impacto entre guías deterministas; composición y certeza factuales; límites de la receta y evidencia humana cuando proceda. |
| Recursos y estado | Fotos, galerías, portada/banderas/fondo cuando se muestren, checks, relaciones e inventarios vinculados | Comparación de integridad determinista; correspondencia visual y experiencia propia humanas. No considerar toda referencia como cobertura completada. |
| Componentes y accesibilidad | Mensajes fijos, fallbacks, estados vacíos, botones, etiquetas accesibles, textos derivados y contactos interpretados | Inspeccionar lo realmente mostrado, incluidos textos TS/HTML y salidas de parsers; claridad y ausencia de metatexto interno. Datos limpios no acreditan mensajes de componentes limpios. |

Clasificar cada criterio según responsabilidad; no sustituir una por otra:

- **Determinista local:** estructura aprobada, formato, rutas, referencias, tipos, hashes, alcance y preservación. Patrones de lenguaje, fechas o repeticiones solo identifican candidatos cuando necesitan contexto.
- **Evaluación semántica:** claridad, tecnicismos, profundidad, patrimonio, selección gastronómica, utilidad de consejos, repeticiones y coherencia del recorrido. No inventa hechos ni ejecuta cambios.
- **Investigación factual:** fuentes, historia/curiosidades, composición, horarios, precios, gratuidades, cierres, canales, sedes y tiempos reales; conserva incertidumbre y límites.
- **Aprobación/evidencia humana:** experiencia personal, decisiones materiales de selección, discrepancias y checkpoints. La modificación controlada conserva EDIT-013/CREATE-001 y la publicación requiere autorización independiente.

Un campo, estructura o mensaje nuevo sin correspondencia revisada produce cobertura incompleta y se informa como tal; no se declara aprobación editorial total. Conservar separadamente no aplicable, revisado, no revisado y pendiente material como descripción de cobertura, sin añadir estados al resultado técnico Factory. Una heurística no concede borrado automático ni convierte una duda en ERROR demostrado.

Comparar contenido y elementos protegidos antes/después; distinguir SHA-256 bruto de comparación normalizada UTF-8/LF. No convertir CRLF a LF ni reformatear fuera del alcance autorizado: los editores existentes preservan formato local. Un hash coincidente no demuestra exactitud factual ni vigencia.

Los [casos aprobados](../examples/README.md) son referencias de alcance específico. La [política incremental](../workflows.md#active--revisión-incremental-y-límite-de-rondas) determina reutilización y checkpoints. La implementación acreditada se describe a continuación; no se deriva automáticamente de QA-003. QA-001 conserva persistencia, excepciones y operación no aprobadas.

### Cobertura implementada — Paso 175A

Esta matriz describe código y límites, sin activar decisiones PENDING ni acreditar revisión editorial total. El [runner](../../../src/app/shared/guide-factory-runner.ts) conserva `FactoryQaResult`, severidades, alcance explícito y conjuntos `generic` / `spanish-municipal`. Las comprobaciones residen en [guide-factory-rules.ts](../../../src/app/shared/guide-factory-rules.ts); el [informe local](../../../scripts/factory-editorial-audit.mjs) reutiliza esas funciones y los snapshots estáticos existentes, sin importar ni ejecutar guías. No es otro motor, un agente operativo ni un canal de publicación.

| Reglas / superficies | Comprobación determinista reutilizada o ampliada | Responsabilidad restante |
| --- | --- | --- |
| EDIT-009/014, QA-003: raíz, Historia, Geografía y Clima, consejos, cultura y contenido de cualquier sección | `collectPublishedGuideText` recorre `nombre`, `titulo`, `descripcion`, `contenido`, `dia`, los ocho campos renderizados de `infoGeneral` y nombre de `guiaRelacionada`. `validatePublishedInternalLanguage` comparte detector con componentes. | Claridad, tecnicismos necesarios, profundidad proporcional, patrimonio y repeticiones: semántica; hechos: investigación. Sin cuotas de longitud ni rechazo por palabras aisladas. |
| EDIT-005/012/015: fichas, itinerarios, secundarios | Recorrido recursivo de `secciones`, `lugares`, `platos`, `subsecciones`, `itinerario`, `zonas`, `puntosPracticos`; `validateGuideItineraryStructure` y reglas municipales conservan sus alcances técnicos. Target de secundario no selecciona padre ni hermanos. | Interés turístico, exterior/interior/espacios, coherencia geográfica, tiempos y flexibilidad: semántica e investigación; no inferirlos del orden del array. |
| EDIT-004/018, RES-007: datos prácticos, contactos y reservas | Tipos/URLs mediante `validateGuideTechnicalUrls`, incluido `tipoReserva`; lenguaje también en `telefono` completo (etiquetas/notas) y fallbacks textuales `web`/`reserva`. `validatePublishedTemporalReferences` produce solo WARNING por aparición operativa fechada o fecha de revisión explícita. | Confirmar entidad, sede, canal, gratuidad/requisitos, fuentes, vigencia y taxonomía temporal. Un año, «actualmente», «obras» o una fecha histórica aislados no prueban caducidad. Temporadas, ediciones y fechas necesarias se conservan. |
| EDIT-007/008/016: Gastronomía y Dónde comer | Se conservan `validateGastronomyFoodProfiles` y marcadores exactos/orden/repetición de bloques en su ámbito municipal existente; lectura del texto internacional con reglas transversales. | Representatividad, variantes, estacionalidad, cobertura plato-establecimiento y líneas «Qué pedir sí o sí»: semántica/factual; no extender automáticamente el schema municipal. Alérgenos: resolver y pruebas existentes; estructura no acredita composición. |
| EDIT-010/011/017: Cultura, fiestas y eventos | Texto transversal; estructura y política de imágenes españolas existentes, avisos temporales sin eliminar fechas. | Identidad local, no duplicación y función histórica/recurrente/edición/anuncio/cierre: semántica/factual. No imponer siete secciones a internacionales. |
| EDIT-006/019: fotos, checks, relaciones e inventarios | `validateGuideImageReferences`, snapshots/fingerprints y controles de alcance existentes; hashes brutos y normalizados a LF separados en el informe. La ejecución es de lectura; comparación antes/después acredita preservación. | Correspondencia visual, derechos pendientes y experiencia propia: evidencia/aprobación humana. Una imagen no demuestra visita ni cobertura definitiva. No se crea otro inventario ni preservación persistente. |
| EDIT-014, QA-003: mensajes, botones, fallbacks y accesibilidad | Extracción AST de texto HTML, atributos públicos y literales en interpolaciones/bindings públicos; mismo detector. Literales TS de producto/auxiliares se incluyen en el inventario como candidatos WARNING, sin ejecutar componentes. | Confirmar qué literales TS llegan a pantalla; composición dinámica, ramas runtime, CSS y sentido del mensaje requieren revisión adicional. Ausencia de coincidencias no acredita cobertura semántica completa. |

El informe registra rutas por aparición, hashes de entradas, identidad de snapshots, publicación por registro y cadenas almacenadas sin mapeo. Estas últimas indican cobertura por resolver, no texto público demostrado: en la inspección de 175A, `infoGeneral.conduccion` de Malta y dos `duracion` de Río están almacenados pero no renderizados por las plantillas actuales. Una ampliación de campos o renderizado exige revisar el mapeo; no se incorpora automáticamente texto privado al detector.

El patrón de lenguaje interno inequívoco sigue siendo ERROR. `validatePublishedLanguageCandidates` mantiene expresiones ambiguas como WARNING para interpretación contextual, fuera de los errores ACTIVE del Fixer. Los avisos temporales no usan reloj, TTL ni periodicidad implícita, no afirman obsolescencia y no autorizan correcciones. No se modifican límites, autorizaciones ni gates. Los hallazgos de componentes se presentan separados de los resultados por guía; no se inventa una aprobación global del sitio.

`guide-editorial-audit.ts` conserva su inventario histórico de completitud, fotos, enlaces y perfiles; no se agregan sus recuentos al QA normativo. Algunos requisitos históricos de completitud práctica/fotográfica no equivalen a obligaciones ACTIVE: no se portan como reglas nuevas ni se endurecen campos cuya obligatoriedad sigue PENDING.

Las [pruebas locales](../../../scripts/factory-editorial-audit.test.mjs) verifican hashes de los siete extractos portables y el alcance de los seis contrastes EX-002: fechas históricas de Malta, cancelación fechada de Malmö y ausencia de un veredicto por regex sobre Copenhague, Roma, Bucarest o impacto compartido de Cádiz. No revalidan fuentes externas. Las pruebas existentes de autorización/result mantienen la comprobación de aislamiento e integridad; el caso Cádiz exige además los mecanismos de perfiles y su evidencia específica, no una comparación léxica de su ejemplo.

Uso local tras compilar los módulos existentes a una carpeta temporal externa: `FACTORY_FIX_OUT_DIR=<salida-compilada> node scripts/factory-editorial-audit.mjs`. Emite JSON por stdout; no escribe artefactos, llama modelos ni cambia guías. No exige nuevas dependencias, servicio o suscripción. Conservar únicamente el entregable/evidencia material según PROC-004; no almacenar logs completos en Git.

### Verificación de consumidores y deuda observada — Paso 175B

La ampliación de 175A conserva el runner y el contrato QA/MCP. Los WARNING `temporal-context` y `language-context` se presentan en QA con el contexto derivado del handoff; no son errores de `active-validation`. El handoff contiene alcance y precondiciones, no resultados QA. Los marcadores internos inequívocos sí impiden preparar un cambio que los introduzca. El candidate representa sintaxis, no aprobación editorial; la QA posterior requiere escritura confirmada. Las pruebas de [result](../../../scripts/factory-fix/result.cases.mjs) evalúan el candidato en memoria con ese contexto y comprueban la preservación de permisos, sin escritura ni acreditación de QA post-write; las de [MCP](../../../scripts/factory-qa-mcp.test.mjs) comprueban transporte fiel de avisos y errores, sin cambiar schemas ni gates.

Una modificación legítima sobre un campo independiente no exige corregir toda la deuda de la guía. La QA scoped conserva su alcance, mientras la QA completa sigue mostrando la deuda: no se silencia, rebaja ni considera corregida. Los invariantes afectados conservan su contexto estructural existente; una selección QA más amplia no concede autorización de escritura. No se amplían los límites del Fixer.

Inventario de los 116 ERROR observados en 175A y conservados en 175B, con guías idénticas a `f2396e87094b3668c6ef22ae12740c05f13b9433`:

| Destino | EDIT-007: perfilAlimentario ausente | EDIT-008: orden de bloques presentes | Total | Publicado |
| --- | ---: | ---: | ---: | --- |
| San Fernando | 14 | 9 | 23 | Sí |
| Sanlúcar de Barrameda | 10 | 0 | 10 | Sí |
| Trebujena | 16 | 0 | 16 | Sí |
| Vejer de la Frontera | 9 | 0 | 9 | Sí |
| Almensilla | 0 | 2 | 2 | Sí |
| Coria del Río | 0 | 11 | 11 | Sí |
| Mairena del Aljarafe | 10 | 0 | 10 | Sí |
| Roma/Vaticano | 17 | 0 | 17 | Sí |
| Bucarest | 12 | 0 | 12 | Sí |
| Río de Janeiro | 6 | 0 | 6 | No |
| **Total** | **94** | **22** | **116** | **110 públicos + 6 Río** |

Naturaleza: los 94 diagnósticos de `validateGastronomyFoodProfiles` indican ausencia del campo, no perfil malformado ni composición/alérgenos incorrectos demostrados. Los 22 de `validateSpanishMunicipalRestaurantEditorialBlocks` indican orden incorrecto de marcadores existentes, no bloques obligatorios ausentes ni duplicación acreditada. Cádiz, Chipiona, Jerez, Rota, Lebrija, Copenhague, Malmö y Malta no aportan ERROR a este inventario. Los diez WARNING temporales de Copenhague (9) y Malmö (1) permanecen separados. No se declara ningún hallazgo falso positivo ni se aprueba una migración de las guías.

El mensaje público del visor sobre el perfil pendiente se sustituye por «La compatibilidad de este plato con tus preferencias alimentarias no está confirmada. Consulta los ingredientes y la preparación con el establecimiento». Conserva incertidumbre, sin describir trabajo interno ni garantizar ausencia de alérgenos o compatibilidad. La [regresión del visor](../../../src/app/components/guide-viewer/guide-viewer.accessibility.spec.ts) exige mantener el estado desconocido y no promocionar la ficha a recomendación compatible. El detector conserva el texto antiguo como caso negativo; la nueva lectura de componentes comprueba que la coincidencia pública desaparece, sin desactivar la regla.

### Contrato semántico y transporte manual — Paso 176A

Implementación local del Auditor, separada del resultado QA determinista y de los permisos del Fixer. Se reutilizan SourceIdentity, snapshot v2, ResolvedTargetRef/TargetLocator, fingerprints y el transporte JSON estricto existente; no se ejecutan módulos de guías ni modelos. Los estados de agentes y gates permanecen. [Flujo y uso](../workflows.md#flujo-manual-offline--paso-176a).

| Pieza | Contrato y garantía |
| --- | --- |
| [Contratos v1](../../../scripts/factory-fix/semantic-review-contracts.ts) | Request del operador; paquete identificado por hash; respuesta estructurada; aceptación sin autorización. Identidad de guía/snapshot, entidad padre, campo/location, spans y fingerprints existentes. |
| [Preparación y recepción](../../../scripts/factory-fix/semantic-review.ts) | Selección explícita de campos y contexto, reglas ACTIVE leídas del registro y secciones canónicas enlazadas, ejemplos EX-002/EX-003 con hashes comprobados. Evidencia aportada como texto inerte con procedencia y versión, sin verificar su veracidad ni abrir URLs. El paquete incorpora `replySchema` (JSON Schema 2020-12) para el revisor; el receptor aplica además las comprobaciones de identidad y coherencia. |
| `SemanticReviewReply` | `schemaVersion`, `packetId`, `snapshotId`, `scope=SELECTED_TARGETS_AND_CRITERIA_ONLY`, `coverage[]`, `findings[]`. No admite flags de aprobación, permisos, llamadas a herramientas o propiedades adicionales. |
| `coverage[]` | Una entrada exacta por target/criterio solicitado: `targetId`, `criterion`, `status=reviewed/omitted/pending`, `assessment=concerns/no-concern/undetermined`, explicación y pregunta factual opcional (`null` si no existe). Omitido/pendiente exige `undetermined`. Un campo aportado solo como contexto no cuenta como revisado. |
| `findings[]` | ID único, target/criterio/ruleId permitido, categoría, gravedad, incertidumbre, justificación, pregunta factual opcional, recomendación y citas literales de referencias existentes. Es obligatorio citar el propio target; otras citas pueden aportar contexto, evidencia o ejemplo. Toda valoración `concerns` necesita hallazgo y viceversa. |
| Categorías | `editorial-issue`, `factual-doubt`, `insufficient-information`, `style-preference`. ERROR solo para propuesta de problema editorial con incertidumbre baja y sin cuestión factual abierta; duda factual requiere WARNING, incertidumbre media/alta y pregunta de investigación. Preferencia estilística es INFO y no infracción. Estas gravedades no se agregan ni sustituyen las del QA determinista. |
| Aceptación | `STRUCTURALLY_ACCEPTED_NOT_SEMANTICALLY_VERIFIED`, `incomplete`, `needsResearch` y autoridad fija `NO_WRITE_NO_PUBLICATION_NO_GLOBAL_APPROVAL`. Una respuesta sin hallazgos solo declara el alcance pedido; nunca aprueba el sitio o la guía completa. |

Los doce criterios del contrato enrutan a decisiones existentes, sin copiar sus reglas: naturalidad → EDIT-009/014; temporalidad → RES-007/EDIT-011; profundidad → EDIT-014/015; patrimonio → EDIT-015; repetición → EDIT-014; gastronomía → EDIT-007/016; establecimientos → EDIT-008/016; itinerarios → EDIT-012/015; cultura local → EDIT-010/017; práctica → EDIT-004/018; perfiles → EDIT-007/016; preservación → EDIT-006/019. La selección no extiende las obligaciones municipales a otras estructuras. Fechas históricas, brevedad suficiente y ausencia de temas irrelevantes no constituyen error por sí mismas; consultar las reglas canónicas y sus ejemplos.

Cada hallazgo admite entre una y 16 citas. Se permiten varias citas distintas de una misma referencia autorizada; la unicidad corresponde al par exacto (`referenceId`, `quote`) dentro del hallazgo, sin concatenaciones ambiguas. Se rechazan pares idénticos repetidos, referencias inexistentes o fuera del paquete y citas no literales; sigue siendo obligatorio citar el propio target. El esquema v1 ya admite estas citas distintas: 176B-R1 corrige la restricción adicional del receptor, conservando el esquema serializado, la versión y las identidades de los paquetes v1 originales. No se regeneran paquetes ni se reparan respuestas para aceptarlas.

Límites de transporte propios: 32 targets, 32 contextos, 16 evidencias, seis ejemplos, paquete de 256 KiB y 128 hallazgos. El JSON reutiliza el decodificador estricto acotado existente (incluido rechazo de claves duplicadas, texto Unicode inválido, propiedades peligrosas y precisión numérica ambigua), sin modificar límites del Fixer. Cambios incluso de bytes sin alteración de valores invalidan conservadoramente el paquete; no hay caché ni periodicidad de reverificación implícita.

Las [pruebas focalizadas](../../../scripts/factory-fix/semantic-review.cases.mjs) contienen un intercambio completo reproducible con request, paquete, respuesta sintética y recepción. `SEMANTIC_EXCHANGE_OUT` permite conservar ese único JSON fuera del repositorio. Comprueban seis ejemplos portables, distinciones temporales/editoriales, cobertura parcial, dudas factuales, rechazos de respuestas obsoletas/manipuladas y preparación estática sobre las 18 guías. Son pruebas del contrato y controles, no evidencia de calidad semántica real ni nueva acreditación de las fuentes históricas.

Limitaciones del transporte v1: no se comprueba por código si la justificación es convincente, el contexto es suficiente o un hecho sigue vigente. La coincidencia literal de una cita demuestra presencia, no veracidad o experiencia personal. Las recomendaciones siguen siendo texto externo no confiable aunque el sobre sea válido. El transporte no automatiza investigación, correcciones, revisión de todo el destino ni handoffs (178); la persistencia y planificación offline se describen en [177A](#registro-y-planificación-incremental-offline--paso-177a). Los targets v1 son nodos del snapshot de una guía; los mensajes de componentes y dependencias compartidas necesitan contexto material explícito y no reciben una identidad de target propia en este contrato. No se declara cobertura semántica automática de esas superficies.

### Calibración semántica y contraste factual — Paso 176C

Aplicación de los [niveles de QA](#niveles-de-gravedad-active) al juicio semántico, aprobada en 176C. ERROR exige un incumplimiento claro y material de una regla ACTIVE, con la incertidumbre baja y ausencia de cuestión factual abierta que ya requiere el contrato v1. WARNING corresponde a deficiencias de calidad, redundancias, desviaciones menores o dudas que requieren valoración. Una preferencia estilística aislada es INFO, no incumplimiento. Justificar la gravedad por la función y el impacto del pasaje; ni su extensión ni un calificativo aislado bastan. Esta calibración no rebaja los errores del Auditor determinista ni cambia sus reglas.

La ausencia de evidencia en un paquete no demuestra falsedad ni ausencia de evidencia en Factory. Separar el juicio editorial de la posibilidad de confirmar un hecho: explicar que una temporada, fecha histórica o diferencia de canales está bien expresada aunque su vigencia factual no quede acreditada. `uncertainty` describe el límite de la valoración; no estima la probabilidad de que el dato sea falso. No crear un hallazgo por defecto para cada dato sin fuente adjunta ni imponer una cuota de hallazgos.

Antes de pedir investigación, delimitar afirmación, entidad/sede, modalidad, periodo y efecto sobre la decisión del viajero. Distinguir una contradicción material de un dato cambiante, de contexto insuficiente y de una duda de escaso impacto. Reutilizar primero contexto local omitido y evidencia disponible según [RES-007](../rules/investigacion.md#active--taxonomía-temporal-y-reutilización-de-evidencias), comprobando su alcance y límites; una afirmación de la propia guía o una URL no sustituyen soporte factual. Si sigue faltando contexto material, declarar la limitación sin resolverla mediante suposiciones.

Agrupar las preguntas que comparten afirmación, entidad o contraste; conservar IDs y cobertura originales sin convertir varios hallazgos en varias investigaciones o correcciones obligatorias. Pedir contraste nuevo solo ante una contradicción relevante sin resolver o necesidad material de confirmar condiciones aplicables al viaje o publicación. Sin fecha o modalidad relevante no exigir todos los eventos MIX, gratuidades desconocidas, variantes posibles de una receta o una medición exhaustiva de colas. No inventar alcohol, comisiones, cierres ni condiciones para justificar la consulta. Una duda de escaso impacto puede quedar documentada sin investigación inmediata; no equivale a certificar el dato ni a aprobar la guía.

Ejemplos de calibración del piloto, de alcance específico; no son guías canónicas ni nuevas reglas editoriales:

| Caso | Valoración posterior | Motivo y límite |
| --- | --- | --- |
| ROMA-002 · EDIT-014 | WARNING, frente al ERROR original. | Redundancia del encuadre y profundidad desproporcionada para una parada breve. Integrar aportaciones conservando identificación y localización; sin cuota de extensión. Comparable a los WARNING MAL-01/02, no a una falsedad histórica. |
| CADIZ-02 · EDIT-008 | WARNING, frente al ERROR original. | Desviación gráfica 🍽️/🧭 sin impacto funcional acreditado; nombre y orden del bloque correctos. Se conserva el marcador canónico, sin aprobar un emoji alternativo ni elevar la diferencia a ERROR automático. No duplica un ERROR determinista existente. |
| MAL-03 y ROMA-001 · EDIT-009 | Se mantiene ERROR. | Acumulación documentada de promoción vacía y pasajes sin función informativa concreta. No se sancionan el entusiasmo, una voz cercana o una palabra aislada. |
| CPH-01 y MAL-05 · RES-007 | Se mantiene WARNING factual condicionado. | Préstamo anunciado y temporadas bien diferenciados; sin caducidad editorial ni falsedad demostradas. Revisar evidencia previa antes de solicitar contraste nuevo. |

Procedencia: piloto 176B sobre HEAD `c573a040e584254ab4e75a840543b8645b3eb9c7`, respuestas originales v1 identificadas por los IDs de hallazgo; manifiesto de 176B-R SHA-256 `61c0e1305540d3f275b413a3e6e1a56d0b1fc2c075b906a748836140842a3060`. Valoración posterior autorizada en 176C; respuestas, severidades originales y expectativas intactas. Los extractos EX-002/EX-003 siguen sin cambios; estos ejemplos calibran QA, no acreditan de nuevo sus fuentes ni experiencia personal.

Registrar la valoración posterior separada de `SemanticReviewReply`, vinculada al paquete, snapshot, hallazgo y hash originales. No sobrescribir ni reenviar como respuesta del evaluador el resultado calibrado. El contrato v1 conserva sus estados, schema y controles: una aceptación estructural no decide la gravedad material, confirma hechos ni autoriza correcciones. El cierre de la capacidad semántica no cierra los hallazgos ni aprueba las guías; las dudas factuales y las correcciones requieren su alcance y autorización correspondientes.

### Registro y planificación incremental offline — Paso 177A

Base local del mismo Auditor, sobre [contratos semánticos v1](../../../scripts/factory-fix/semantic-review-contracts.ts), SourceIdentity, snapshots, TargetLocator y recepción existente. [Metadatos](../../../scripts/factory-fix/semantic-incremental-contracts.ts), [almacén](../../../scripts/factory-fix/semantic-incremental-store.ts), [planificador](../../../scripts/factory-fix/semantic-incremental.ts) y [pruebas](../../../scripts/factory-fix/semantic-incremental.cases.mjs). No añade agente, motor editorial, permisos del Fixer ni otro schema de respuesta. [Operación manual](../workflows.md#registro-incremental-manual--paso-177a).

El registro conserva los bytes de request, respuesta e instrucciones entregadas en blobs SHA-256, junto con el paquete v1 preparado y su aceptación estructural. Por target/criterio guarda identidad histórica, huella de valor, contexto, reglas ACTIVE aplicables, ejemplos, evidencia, dependencias públicas declaradas, condiciones, fecha límite opcional y procedencia. La valoración humana posterior referencia hallazgo y revisión originales; nunca sustituye severidades o resultados originales.

El plan exige request y locators actuales, vuelve a resolver fuente/catalogación/snapshot y compara huellas materiales sin convertir el snapshot histórico en una petición actual. Las identidades de correspondencia usan propiedades y discriminadores ya obtenidos por el lector estático. Un reordenamiento dentro de una colección con identidad única puede conservar cobertura; nombres duplicados, entidades anónimas, cambio de padre o renombrado requieren reconciliación, sin elegir por índice o similitud textual. Una nueva identidad de catálogo no oculta el historial pendiente.

| Dimensión | Tratamiento incremental |
| --- | --- |
| Contenido | Comparar fingerprint del nodo; bytes ajenos o trivia no equivalen a contenido revisado distinto. Resolver de nuevo spans y targetId actuales. |
| Contexto | Conservar todos los contextos y otros targets entregados en ese paquete: son dependencias potenciales. Una alteración puede afectar al juicio sobre otro target; los campos ajenos al subconjunto no invalidan toda la guía. |
| Reglas, ejemplos e instrucciones | Comparar decisiones/extractos ACTIVE pertinentes al criterio y ejemplos seleccionados, no hashes de documentos completos. Las instrucciones se extraen de las secciones canónicas de contrato, calibración y flujo manual, más el alcance adicional del operador; entregar ese texto con el paquete. No adjudicar instrucciones nuevas a una evaluación histórica. |
| Dependencias compartidas | Hash de archivos públicos `src/` declarados por par. Una dependencia antigua omitida en una solicitud posterior sigue comprobándose. Declarar materialmente componentes/resolvers/modelos pertinentes; no se infiere automáticamente su grafo. |
| Evidencia y condiciones | Comparar contenido/procedencia/versión y condiciones de aplicación. La fecha límite es explícita y opcional; sin TTL o periodicidad inventados. Caducidad o soporte insuficiente no certifican falsedad ni activan investigación automática. |
| Hallazgos y valoración humana | Mantener hallazgos pendientes incluso tras una revisión posterior sin hallazgos. La calibración queda separada. 177A no implementa cierre automático ni resolución de hallazgos. |

Estados de planificación: `PENDING_REVIEW`, `REUSABLE`, `INVALIDATED`, `UNRESOLVED_FINDING`, `FACTUAL_CONTRAST_REQUIRED` y `CONTEXT_INSUFFICIENT`. Se acompañan de motivos, IDs históricos, hallazgos y ejes separados `semanticReusable`, `factualStatus`, `factualContrastRequired` y `contextInsufficient`; pueden coexistir problemas aunque solo haya un estado principal. Reutilizar un juicio que ya expresa una duda no confirma el dato. `supported` registra lo declarado por el operador, no una certificación externa. Ausencia de evidencia adjunta no genera por sí sola contraste obligatorio; no se modifican los 116 errores heredados ni los diez avisos temporales del QA determinista.

Almacén explícito y dedicado fuera del repositorio: journal v1 con eventos encadenados, blobs inmutables y ancla `{version, storeId, sequence, hash}` que el operador conserva y proporciona al recuperar. Publicación exclusiva tras escritura y fsync, sin sobrescribir nombres; concurrencia, corrupción, tip ausente, ancla obsoleta o staging interrumpido bloquean el uso. No se recupera seleccionando silenciosamente el último archivo ni se trunca el diario. Integridad por hashes y ancla confiable no equivale a firma de autenticidad o aislamiento frente al dueño del sistema de archivos. Mantener un único registro autorizado y su ancla; no crear uno vacío ni usar copias divergentes para reiniciar rondas. Está ligado al checkout; una migración o recuperación requiere reconciliación humana explícita.

Límites propios del registro: 512 eventos, blobs de 512 KiB, 32 paquetes y 384 pares por lote, 16 dependencias compartidas por par; no amplían los límites v1 ni los económicos. La reserva manual consume ronda aunque falle o no llegue una respuesta; volver a recibir el mismo paquete dentro de esa reserva no permite registrarlo dos veces. Las familias presupuestarias conectan lotes por ruta catalogada o archivo de guía, de forma conservadora incluso para selecciones disjuntas de la misma guía. Etiquetas, nuevos packetId, exports o subdivisiones no reinician el contador. Inicial y comprobación focalizada consumen las dos rondas; ampliar alcance o continuar necesita checkpoint humano trazable para una sola ronda adicional. Ni reserva ni checkpoint conceden gasto, ejecución, escritura o publicación; los gates de AVA-76 permanecen.

Las pruebas usan fixtures sintéticas solo para el protocolo y, mediante ubicación externa explícita, resultados reales de 176 con originales y calibración intactos. Una identidad v1 compatible no basta para reutilizar el piloto: las instrucciones efectivamente entregadas deben coincidir con las actuales y conservarse las demás condiciones. No se ejecutan nuevas evaluaciones, investigación, writer, readiness, source leases, modelos ni handoffs de 178.

La importación histórica exige que el receptor v1 pueda validar aún los originales contra las entradas actuales. Si ya están obsoletos, no se reescriben ni se elude el receptor para importarlos. Las conclusiones registradas antes de un cambio sí pueden compararse después con la selección actual; una migración histórica adicional queda fuera de esta base.

Operabilidad 177B: [transporte CLI entre procesos](../workflows.md#transporte-incremental-entre-procesos--paso-177b), sobre las mismas funciones y ancla explícita. Las [pruebas incrementales](../../../scripts/factory-fix/semantic-incremental.cases.mjs) incluyen invocaciones independientes, cantidades por escenario, lectura de originales/calibraciones y rechazos de anclas, blobs y escrituras interrumpidas. `semanticReusable=true` puede coexistir con hallazgos sin resolver: no equivale a contenido aprobado. La familia por guía sigue conservadora; no se atribuye independencia automática a lotes disjuntos ni cobertura a dependencias nunca declaradas.

### Handoffs offline y prechequeo de candidatos — Paso 178A

El [adaptador](../../../scripts/factory-fix/audit-handoff.ts) y sus [pruebas focalizadas](../../../scripts/factory-fix/audit-handoff.cases.mjs) reutilizan snapshots/TargetLocator, Auditor determinista, recepción v1 ya registrada, planificador incremental, manifiestos de autorización, candidate, diff mínimo, validación ACTIVE, resultado y QA handoff. [Operación y separación de autoridad](../workflows.md#handoffs-auditor--candidato--prechequeo-qa--paso-178a). El rol Fixer/Editor conserva su estado y contrato; no se habilita operación real.

Comprobar: correspondencia origen/par actual/regla ACTIVE; ancla y motivos de vigencia; calibración separada; agrupación sin pérdida de procedencias; autorización independiente; relación exacta campo/acción; ausencia de cambios colaterales; prechequeo sobre memoria y handoff postpersistencia sin ejecutar. Un ERROR no es permiso, una cita no es prueba de veracidad y una duda factual no es una corrección. WARNING temporales/contextuales se conservan para valoración; preferencias estilísticas no pasan automáticamente a incumplimientos.

Los tests pueden consumir registros sintéticos **ya existentes** como fixtures de protocolo y consultar el piloto histórico en lectura; no crean evaluaciones ni reservan comprobaciones ficticias. Comparar anclas, contadores y originales antes/después. El resultado offline se conserva fuera del repositorio con hashes y las necesidades pendientes; no cierra hallazgos del registro. La cobertura escalar acotada y el bloqueo de orígenes anteriores a la última revisión se explican en el workflow, sin alterar reglas editoriales o límites de rondas.

## Hechos observados — No normativos

El repositorio dispone de una auditoría editorial y tests parciales. La auditoría no comprueba todos los aspectos anteriores y sus resultados no constituyen por sí solos una aprobación editorial.

## PENDING — Operación futura de QA

QA-001 conserva sus pendientes de operación general. La base semántica offline acotada de 177A no resuelve el almacenamiento global de QA, la aceptación final de guías, la integración de agentes o CI, ni activa las decisiones siguientes.

- implementación de validadores;
- scripts npm;
- integración con tests;
- almacenamiento de resultados;
- identificación estable de códigos de error;
- excepciones justificadas;
- responsable final de aprobación;
- proceso de waiver/aceptación de warnings;
- historial de auditorías;
- integración con agentes;
- ejecución en CI;
- política final para aprobar guías con WARNING;
- accesibilidad completa;
- derechos/licencias de imágenes.
