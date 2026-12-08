# Tarjeta de información práctica · 3 de noviembre de 2026

Implementada localmente para todas las fichas del visor: itinerarios y fichas generales. Sustituye la presentación anterior de contactos y datos prácticos. Orden aprobado por el usuario; pendiente de publicación.

## Comportamiento

- Tarjeta marfil, azul petróleo y verde, con dirección, accesos a Maps, web oficial y reservas cuando esos datos existen.
- Orden aprobado: dirección; cómo llegar; horarios y precios desplegables; reservar; teléfonos; web oficial. Los demás datos prácticos permanecen con los desplegables y el acceso combinado «Web y reservas» ocupa la posición de reservar.
- Un único acceso «Web y reservas» cuando ambos campos apuntan al mismo destino. Los destinos con consultas diferentes se conservan por separado.
- Teléfonos agrupados por entidad, con formato visible, notas y destinos independientes. Se reutiliza el parser ya validado.
- Si la reserva por teléfono coincide con un número visible, esa fila muestra «Reservar» y no se crea otro botón para el mismo número. Si el teléfono no está listado, se muestra «Reservar por teléfono».
- Horarios, precios, precios orientativos, acceso y fechas se conservan íntegros en desplegables nativos independientes. Las fichas que solo tienen datos informativos utilizan una variante compacta.
- Navegación telefónica y de mapas nativos sin nueva pestaña. Los enlaces web abren otra pestaña e incluyen `noopener noreferrer` y un nombre accesible que lo anuncia.
- Se mantiene la medición existente de Maps, web y reservas; no se añaden teléfonos ni direcciones a los eventos. Las llamadas ordinarias conservan su navegación nativa.
- No se inventan botones para reservas ausentes. Las instrucciones y URL inválidas se conservan como texto informativo sin enlace.

## Datos conservados

No se ha modificado el archivo de la guía de Jerez durante esta ampliación. SHA-256 antes y después: `3ab513ff6437691b9602185a73ef1ee32664cbcceb922c904c2c2b468b24fe9c`.

La galería del Alcázar sigue teniendo sus dos fotos reales y las dos portadas provisionales intercaladas en el orden del usuario. El resto del contenido y de los datos editoriales tampoco se ha alterado.

## Validación

- **159/159 pruebas correctas**, incluidas nueve pruebas nuevas de la tarjeta práctica: agrupación, deduplicación, reservas telefónicas, mapas nativos, desplegables, datos ausentes, instrucciones sin enlace y medición. Se comprueba que la aplicación no cancela los clics normales de llamada ni de navegación.
- Compilación de producción y preparación de GitHub Pages correctas. Aviso de tamaño inicial: 3,98 MB frente al presupuesto orientativo de 3 MB, dentro del límite de error.
- Las **16 rutas** responden localmente y renderizan sus guías en Chrome, sin excepciones JavaScript.
- Tarjetas revisadas a **320, 390, 768 y 1440 px**, sin desbordamiento y con objetivos pulsables de al menos 48 px. Todas las pestañas de Jerez revisadas a 320, 390 y 1440 px.
- Teclado: Tab entre números, foco visible y apertura nativa de los desplegables con Enter.
- Comprobados el botón combinado de Tío Pepe, la reserva por teléfono de Venta Esteban y la ausencia de un botón de reserva inventado en Grupo Estévez.
- Conservadas y comprobadas las cuatro entradas de la galería del Alcázar.
- Sin errores de espacios en el diff. No se han iniciado llamadas reales ni se acredita prueba en teléfono físico.

## Paquete y evidencias

- Paquete con el orden aprobado: `main-6IHEI4YO.js`.
- SHA-256: `f20f724652a5b98cd48661f1c06c17ff84b028b540f5e81a0a9225cae051f84a`.
- Las 16 entradas directas apuntan al mismo paquete y existe el fallback 404.
- Pruebas de funcionalidad previas al ajuste final de orden: [179H-e9a41ead64be](#evidencias-portables-179i) (159/159).
- Compilación del orden aprobado: [179H-499a1d3c7ff2](#evidencias-portables-179i).
- Revisión completa anterior: [179H-0f73dd8beaa6](#evidencias-portables-179i) y [179H-7916ade2e5ba](#evidencias-portables-179i). Comprobación del orden aprobado, horarios antes de precios, enlaces y conservación de fotos: [179H-d8c3e22c5f45](#evidencias-portables-179i).
- La guía de Jerez conserva el mismo SHA-256 indicado arriba tras reordenar.
- Capturas del orden aprobado: [179H-e6a7b29efad5](#evidencias-portables-179i), [179H-210a75b1622d](#evidencias-portables-179i) y [179H-11914886f6f9](#evidencias-portables-179i).

No se ha creado commit, realizado push ni desplegado esta ampliación.

## Evidencias portables 179I

Extractos mínimos de resultados históricos; no constituyen una ejecución nueva ni acreditan la vigencia actual del producto o de sus fuentes. Véanse la [procedencia y el ancla del archivo](2026-11-03-jerez-ava-58-prepublicacion.md#procedencia-del-archivo-179h).

| ID estable | Extracto y alcance | SHA-256 del original |
| --- | --- | --- |
| `179H-e9a41ead64be` | Extracto: «Executed 159 of 159 SUCCESS». Corresponde a la fase previa al ajuste final de orden. | `f2812cbe390291c83b2f921855181ccc51cc3dec2e9e7a490545f0b28c32329d` |
| `179H-499a1d3c7ff2` | Extractos: compilación completada; paquete inicial 3,98 MB. No acredita publicación. | `deadd871f5851d379f81bbe6b78158b5a4a2c24558de59431ca639355b9ae93d` |
| `179H-0f73dd8beaa6` | 16 rutas y cero errores JavaScript; sin desbordamiento a 320/390/768/1440; combinedWebBooking y phoneReservationDeduplicated verdaderos; galería con cuatro entradas. | `23c48404bf28692c78ac7e52442f39fb57d2f62196e4f517100a84a40ef1a50f` |
| `179H-7916ade2e5ba` | Registro anterior de navegador: runtimeErrors vacío y comprobaciones de las 16 rutas. No confundirlo con la comprobación focalizada del orden final. | `657e489adbb7aeeb8882779bb25d9683c9f27768955f4fcc457f53d779863459` |
| `179H-d8c3e22c5f45` | Extractos: hoursBeforePrices=true y alcazarPhotosPreserved=true; orden aprobado registrado desde cabecera y dirección hasta teléfonos y web. | `58926bded05b9245c716fcaa3be37fdd809e43195a6c1ff23b4971e00d1c41dc` |
| `179H-e6a7b29efad5` | Captura histórica documentada del orden aprobado en móvil. | `79e292a9387247e94a4874a61f99c4e96a916b7e72795d737ed93fa5806a44df` |
| `179H-210a75b1622d` | Captura histórica documentada con información práctica desplegada. | `8a109d19d2f8f1f11769d271480c318a6d465d338d7382680d2cb84743e06f00` |
| `179H-11914886f6f9` | Captura histórica documentada de teléfonos dentro de la tarjeta práctica. | `cb785444c1f5130e29bf0ff8c2f0add07f0a1fa35595268c616e306969e7f938` |
