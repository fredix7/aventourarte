# Jerez y AVA-58 · Revisión previa a publicación

La ampliación posterior de la interfaz práctica y su paquete actualizado se documentan en [Tarjeta de información práctica](2026-11-03-tarjeta-informacion-practica.md), con 159 pruebas correctas. Los datos editoriales de Jerez se conservan.

**Preparados técnicamente para subir y desplegar.** Revisión del 3 de noviembre de 2026 en `developer`, base `0446846`. Sin commit, push ni publicación realizados. La rama remota `developer` se ha consultado y coincide con esa base.

## Ajustes realizados durante la revisión

- Se conserva la actualización editorial del usuario y la tarjeta de teléfonos aprobada, incluido su borde superior verde.
- Se corrige la regresión del enlace de Palacio Pemartín: la dirección del Centro Andaluz de Documentación del Flamenco presenta problemas de certificado en el comprobador HTTPS y falla también en la lectura web. Se utiliza su [ficha institucional de la Junta](https://www.juntadeandalucia.es/organismos/culturapatrimoniohistoricoydeporte/servicios/directorio-instituciones/detalle/3763.html), que responde correctamente y publica los contactos, la gratuidad y las modalidades de visita.
- Se reconcilia la prueba de recetas variables con el comportamiento conservador de alérgenos ya existente: los posibles alérgenos del registro no desaparecen por una lista parcial en la ficha. Se añaden tres regresiones sobre prioridad de recetas completas, deduplicación y clasificación. No se modifica el comportamiento existente para satisfacer una prueba antigua.
- Se limpian dos espacios al final de líneas de Jerez. `git diff --check` correcto.
- Se conservan las dos fotos reales y las dos referencias de portada provisional de la galería del Alcázar, en su orden original. Se habían retirado interpretando una nota antigua de Notion; se han repuesto tras la observación del usuario. No se deben retirar fotografías provisionales sin una indicación actual del usuario.

## Validación de la entrega

| Comprobación | Resultado |
| --- | --- |
| Suite completa Angular/Chrome | 150/150 correctas |
| Pruebas de teléfonos incluidas | 11/11 correctas |
| Auditoría de contenido de Jerez | 102/102 fichas completas, cero errores |
| Datos prácticos de Jerez | 81/81 fichas completas |
| Enlaces almacenados de Jerez | 157/157 con formato válido |
| Perfiles de alérgenos | 21/21 disponibles |
| Cobertura fotográfica | 20 fichas con foto específica, 51 con portada provisional, ninguna sin referencia; 31 fichas no sujetas a foto |
| Imágenes remotas | 33/33 referencias únicas disponibles como imagen |
| Teléfonos del proyecto | 247 campos, 294 enlaces válidos en la interpretación actual |
| Teléfonos de Jerez | 59 campos, 88 enlaces independientes |
| Tarjetas responsive | 320, 390, 768 y 1440 px, sin desbordamiento; filas de al menos 48 px |
| Teclado | Tab entre números y foco visible |
| Pestañas de Jerez | Todas revisadas a 320, 390 y 1440 px, sin desbordamiento horizontal de página |
| Rutas directas | Las 16 responden localmente y renderizan su destino en navegador |
| Paquete Pages | Base `/aventourarte/`, 16 entradas directas y fallback 404 |
| JavaScript | Sin excepciones durante la revisión local |

La comprobación de teléfonos acredita que cada número se representa y apunta a su propio destino. Los clics se han interceptado en las pruebas para evitar llamadas reales; no se acredita prueba en teléfono físico ni lector de pantalla real.

## Enlaces externos y revisión de fuentes

La comprobación automática inicial cubre 85 URL únicas de web/reserva y 33 imágenes. Las imágenes y 82 URL respondieron correctamente. Las otras tres incidencias se investigaron:

- **Centro Andaluz de Documentación del Flamenco:** corregido mediante la ficha institucional citada arriba. Los teléfonos publicados coinciden con la guía.
- **Grupo Estévez:** el comprobador Node no verifica su cadena de certificados, pero Chrome abre la página de visitas y obtiene el título «Visitas | Bodegas José Estévez» sin página de error. Se mantiene el enlace oficial.
- **Álvaro Domecq:** el comprobador recibe 403 y Chrome muestra una comprobación antirrobots. La lectura web sí recupera el contenido de [visitas de la bodega](https://www.alvarodomecq.com/visitas/). Se mantiene el enlace; no se presenta como enlace roto ni como una reserva completada.

Se ha realizado un contraste dirigido de cambios prácticos con fuentes primarias:

- [Alcázar · tarifas oficiales](https://www.jerez.es/webs-municipales/conjunto-monumental-del-alcazar/informacion/tarifas): grupos, centros educativos y gratuidad de la visita BIC.
- [Tío Pepe · experiencias y reservas](https://www.tiopepe.com/es/experiencias): nueva URL disponible y modalidades de visita.
- [Yeguada Cartuja · entradas](https://yeguadacartuja.com/entradas/): nueva URL disponible, sesiones, tarifas principales y condiciones.
- [Zoobotánico · información, horarios y tarifas](https://www.zoobotanicojerez.com/horario-tarifas-acceso/informacion-general-horarios-tarifas): edades, horarios y contactos publicados.
- [Parroquia Cuatro Evangelistas · apertura de templos](https://parroquia4evangelistas.es/apertura-templos/): aperturas de San Mateo, San Marcos y San Juan y solicitud de grupos.
- [Bodegas Tradición · visitas](https://bodegastradicion.es/visitas-responsive/): duración y contenido de las distintas modalidades. La guía remite a la venta para tarifas variables.
- [Semana Mundial del Enoturismo · Ayuntamiento](https://www.jerez.es/evento-simple-portada/dia-mundial-del-turismo-jerez) y [Día Internacional del Flamenco · Turismo de Jerez](https://www.turismojerez.com/detalle-fiestas/dia-internacional-del-flamenco-jerez): eventos incorporados y fechas generales.
- [Circuito de Jerez · historia](https://circuitodejerez.com/circuito/): pista operativa e inaugurada en 1985.

Esta revisión dirigida y la auditoría estructural no equivalen a verificar de nuevo cada afirmación histórica o cada precio de toda la guía. La información práctica conserva sus condiciones de consulta y reserva; no se inventan visitas, degustaciones ni fotografías realizadas.

## Paquete final y evidencias

- JavaScript: `main-RBXUV4LT.js`.
- SHA-256: `63022c84798cb1e031fef5f3ee381f0fe99f9ec7b2dd49c2decb72822d54846a`.
- Las 16 entradas de guía incluyen ese mismo archivo.
- Evidencias: [179H-8a1fa007c0b8](#evidencias-portables-179i), [179H-408b49cf66c4](#evidencias-portables-179i), [179H-fc7da20f7b1a](#evidencias-portables-179i), [179H-ff8f2fd20678](#evidencias-portables-179i), [179H-3c7475b9b7db](#evidencias-portables-179i), [179H-9d5ea737b85f](#evidencias-portables-179i) y capturas de la implementación en [179H-f79bd5cc714d](#evidencias-portables-179i).

## Pendientes no bloqueantes y siguiente paso

El paquete inicial sigue en 3,97 MB frente al presupuesto orientativo de 3 MB; la compilación queda dentro del límite de error configurado. Las 51 fotografías provisionales y futuras experiencias personales permanecen como ampliaciones editoriales y no impiden publicar este ciclo.

El siguiente paso es crear el commit de la entrega, subir `developer`, desplegar el paquete de GitHub Pages y comprobar en producción la guía de Jerez, los teléfonos y las rutas directas. AVA-58 debe permanecer En revisión hasta esa validación pública. Este informe no acredita que se haya desplegado.

## Evidencias portables 179I

Extractos mínimos de resultados históricos; no constituyen una ejecución nueva ni acreditan la vigencia actual del producto o de sus fuentes. La procedencia y el ancla se detallan debajo.

| ID estable | Extracto y alcance | SHA-256 del original |
| --- | --- | --- |
| `179H-8a1fa007c0b8` | Extracto de cierre: «Executed 150 of 150 SUCCESS»; posterior al intento con fallo de la evidencia 179H-19cbeb5d4c03. | `3468ce0478175ea0cb6c2bcc5905a4fdad036607fa901a1701e8f34ee1c5f631` |
| `179H-408b49cf66c4` | Extractos: compilación completada; paquete inicial 3,97 MB. No acredita despliegue. | `81122bc9d914f6e80d879ada0303219996fcbc37cbd610451a1922277e2afb85` |
| `179H-fc7da20f7b1a` | 102/102 entidades y 81/81 fichas prácticas completas; 157/157 enlaces válidos; 21/21 perfiles; cero errores y 51 avisos de foto provisional. | `af23e2055ee588b48aa9673ffba21a4d331916cf17d48bf098b9738adba475cd` |
| `179H-ff8f2fd20678` | 118 comprobaciones históricas (85 URL y 33 imágenes); se conserva el contexto de las tres incidencias descritas en este informe, sin repetir consultas externas. | `b60e320d8b98d64e4f0b856900815910ea6db5f9a9d98450fbf2a67a7521282a` |
| `179H-3c7475b9b7db` | main-RBXUV4LT.js; SHA-256 63022c84798cb1e031fef5f3ee381f0fe99f9ec7b2dd49c2decb72822d54846a; 16 rutas y fallback404=true. | `3d8135b603e72516d0340cec8a040d1d575ad399192bfa3224dad17512ca17eb` |
| `179H-9d5ea737b85f` | Snapshot anterior: 16 rutas, cero errores JavaScript y anchos 320/390/768/1440 sin desbordamiento. Su galería tiene dos entradas; no se atribuyen a este snapshot las cuatro entradas de la revisión posterior. | `d5ff48dc8db09a3f56245b2cee7cf000a611cd037f2d100df79c7e1616bccf26` |
| `179H-f79bd5cc714d` | Grupo histórico de cinco archivos: el snapshot anterior, registro de navegador y tres capturas telefónicas. La galería final de cuatro entradas se acredita en la revisión posterior de información práctica, no en este grupo. Miembro: `checks.json`. | `d5ff48dc8db09a3f56245b2cee7cf000a611cd037f2d100df79c7e1616bccf26` |
| `179H-f79bd5cc714d` (continuación) | Miembro: `external-browser.jsonl`. | `4955a3b190c0fa86eeadad7cc52c66ba4443da91c48054b770d36a47d6aa2d2b` |
| `179H-f79bd5cc714d` (continuación) | Miembro: `jerez-telefono-unico-movil.png`. | `d0be946b0f2f36e427e5530ce96cb22776f677aa9ca8ec96ec581b698b4a4e76` |
| `179H-f79bd5cc714d` (continuación) | Miembro: `jerez-telefonos-escritorio.png`. | `900da221606125ced7fae0cbd23781f155fc5b7c807a93f3c0f3fa2061293d5b` |
| `179H-f79bd5cc714d` (continuación) | Miembro: `jerez-telefonos-movil.png`. | `4f83001f068fc556eceb297afcf2ed41dc4a494885ad424f9139a4e7e4882176` |

### Procedencia del archivo 179H

La transcripción de 179I conserva las conclusiones y fases de la revisión del 3 de noviembre de 2026; no repite pruebas, consultas externas ni validaciones visuales. Los documentos previos están identificados en la versión Git `d064fbf3775369b42b1eff30714d109f3fd7f34e`; esa versión de conservación no es el commit de ejecución de las pruebas históricas. La base histórica de prepublicación sigue siendo la indicada al inicio de este informe.

Archivo privado lógico `179H-2026-12-08`, directorio `2026-12-08-179H` dentro de `AvenTourArte-Archive`. Los IDs siguientes resuelven a rutas relativas en `REFERENCIAS-PORTABLES-PROPUESTA.json` y `MANIFIESTO-CONSERVACION.json`. Ancla SHA-256 de `MANIFIESTO-ARCHIVO-SHA256.json`: `4f8093574eaa5e33552f63416727670a90fa4887d3e26fb31b7f8e2a2955a588`. El conjunto puede trasladarse manteniendo sus rutas relativas; los extractos y hashes de estos tres documentos son autocontenidos y no dependen de enlaces a carpetas temporales o a una ruta absoluta del propietario. Los originales completos permanecen privados, fuera de Git, conforme a [PROC-004](../aventourarte/workflows.md).

## Cierre operativo de artefactos — 179I

Aplicar [PROC-004](../aventourarte/workflows.md) en cada validación: registrar sus rutas de salida y perfiles propios, conservar el resultado final y la evidencia material necesaria con su procedencia y hashes, finalizar los procesos y retirar únicamente sus temporales prescindibles identificados y autorizados. Para Karma, registrar los UUID creados bajo `dist/test-out/`; para QA de navegador, usar un perfil exclusivo de la tarea, separado de perfiles personales. Comprobar referencias y ausencia de puntos de reanálisis antes de retirar esos artefactos. No ampliar la retirada por antigüedad, por un patrón de nombres ni a directorios mixtos. Esta medida operativa no modifica runners ni introduce automatizaciones de borrado.
