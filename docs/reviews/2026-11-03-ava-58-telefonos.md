# AVA-58 · Tarjetas de contacto telefónico

Implementación local en `developer`, revisada el 3 de noviembre de 2026. Tarea: [AVA-58](https://www.notion.so/3caab8fef67c81caa7bcefa58e3386b2). Pendiente de publicación y aceptación en producción.

## Resultado

Las fichas del itinerario y las fichas generales del visor usan el mismo componente de contacto. Fondo marfil, texto azul petróleo, borde superior verde a juego con los enlaces y una fila pulsable por número. El borde cobrizo de la propuesta inicial se ha sustituido tras la revisión visual del usuario. Un único teléfono utiliza la misma tarjeta compacta. No se añade un diálogo previo a la llamada.

El parser conserva el orden, las entidades y las notas editoriales, incluidos WhatsApp, visitas guiadas y extensiones. Interpreta `/`, saltos de línea y etiquetas consecutivas; conserva el formato visible y normaliza únicamente el destino `tel:`. Las notas de WhatsApp siguen siendo información editorial, sin inventar un enlace a ese servicio. Las extensiones quedan visibles para introducirlas durante la llamada.

Los datos ausentes no muestran tarjeta. Las entradas incompletas, fechas, enlaces web y texto no telefónico quedan como texto. No se cambia el esquema de las guías ni sus campos originales. El parsing se ejecuta al cambiar el input y el componente usa detección de cambios OnPush.

## Validación

- Tipos: `tsc --noEmit -p tsconfig.spec.json`, correcto.
- Pruebas nuevas: **11/11 correctas** (8 del parser y 3 del componente con plantilla real).
- Suite completa tras la revisión conjunta con Jerez: **150/150 correctas**.
- Se ha reconciliado la prueba anterior de alérgenos con la fusión conservadora ya implementada: Carbonara variable conserva leche y huevo como posibles. Se añaden regresiones de la prioridad de recetas completas, deduplicación y clasificación de coincidencias. No se cambia el comportamiento de los alérgenos para hacer pasar la prueba.
- Producción: compilación correcta con base `/aventourarte/`, paquete final `main-RBXUV4LT.js`. Aviso de tamaño inicial: 3,97 MB frente al presupuesto orientativo de 3 MB.
- Preparación de GitHub Pages correcta: 16 rutas de guía y fallback 404 generados.
- Inventario del código actual: **247 campos de teléfono, 294 enlaces**; en Jerez, **59 campos y 88 enlaces**, sin entradas telefónicas actuales omitidas por el parser. Esto comprueba interpretación, no la vigencia factual de los números.
- Navegador sobre el paquete de producción local: anchos **320, 390, 768 y 1440 px**, sin desbordamiento de la tarjeta ni de los enlaces; objetivos táctiles de al menos **48 px** de alto.
- Teclado: Tab entre destinos independientes y foco visible. Etiquetas accesibles por entidad, número y nota. Sin errores JavaScript durante la revisión. No sustituye una prueba con lector de pantalla o teléfono físico.
- El ejemplo de Grupo Estévez mantiene los destinos `tel:+34956321004`, `tel:+34608492097` y `tel:+34660842590`. Activación comprobada interceptando los clics para no iniciar llamadas reales.
- Comprobado también el segundo tipo de ficha: 16 tarjetas de restaurantes en Jerez.
- Diff de los archivos de esta entrega sin errores de espacios.

## Evidencias locales

- [179H-19cbeb5d4c03](#evidencias-portables-179i): intento previo con un fallo; el cierre conjunto 150/150 se conserva en [prepublicación](2026-11-03-jerez-ava-58-prepublicacion.md#evidencias-portables-179i).
- [179H-9d5ea737b85f](#evidencias-portables-179i): medidas y comprobaciones en navegador.
- [179H-a33273ea75ab](#evidencias-portables-179i): tarjeta real con tres números.
- [179H-ee5522822e85](#evidencias-portables-179i): tarjeta real con un número.
- [179H-0dd30b5b3324](#evidencias-portables-179i): tarjeta en escritorio.
- [179H-e9093b9b6658](#evidencias-portables-179i): comprobación de todos los campos actuales.
- [179H-4ef2a207495f](#evidencias-portables-179i): comparación del caso de alérgenos independiente de la UI telefónica.

## Pendiente de entrega

Publicar y comprobar la versión pública antes de marcar AVA-58 como Finalizadas. La revisión técnica conjunta está superada; se detalla en [Jerez y AVA-58 · Prepublicación](2026-11-03-jerez-ava-58-prepublicacion.md). No se ha creado commit, realizado push ni publicado durante esta tarea. Los cambios editoriales de Jerez y el comportamiento de alérgenos se conservan, con la corrección del enlace institucional de Palacio Pemartín y limpieza de dos espacios finales.

AVA-58 figura en Notion como **En revisión**. El registro técnico detallado permanece en este informe local.

## Evidencias portables 179I

Extractos mínimos de resultados históricos; no constituyen una ejecución nueva ni acreditan la vigencia actual del producto o de sus fuentes. Véanse la [procedencia y el ancla del archivo](2026-11-03-jerez-ava-58-prepublicacion.md#procedencia-del-archivo-179h).

| ID estable | Extracto y alcance | SHA-256 del original |
| --- | --- | --- |
| `179H-19cbeb5d4c03` | Intento previo: 147 pruebas, un fallo en recetas variables de alérgenos. El cierre posterior 150/150 está en la evidencia 179H-8a1fa007c0b8 de prepublicación. | `bd5cf5d1cd76e3af2cbe4ea186b31efad06f9beeec51502c1725ec2d72ae57c3` |
| `179H-9d5ea737b85f` | Snapshot anterior: 16 rutas, cero errores JavaScript y anchos 320/390/768/1440 sin desbordamiento. Su galería tiene dos entradas; no se atribuyen a este snapshot las cuatro entradas de la revisión posterior. | `d5ff48dc8db09a3f56245b2cee7cf000a611cd037f2d100df79c7e1616bccf26` |
| `179H-a33273ea75ab` | Captura histórica documentada de la tarjeta con tres números; no es una nueva revisión visual. | `4f83001f068fc556eceb297afcf2ed41dc4a494885ad424f9139a4e7e4882176` |
| `179H-ee5522822e85` | Captura histórica documentada de la tarjeta con un número. | `d0be946b0f2f36e427e5530ce96cb22776f677aa9ca8ec96ec581b698b4a4e76` |
| `179H-0dd30b5b3324` | Captura histórica documentada de la tarjeta en escritorio. | `900da221606125ced7fae0cbd23781f155fc5b7c807a93f3c0f3fa2061293d5b` |
| `179H-e9093b9b6658` | Procedimiento histórico del inventario telefónico; conservado para reproducción, no ejecutado en 179I. | `13836383a2aa4707bfb58cb8cd66c2f3f0577434adc7d4bee9ad4967b374554b` |
| `179H-4ef2a207495f` | Procedimiento histórico de comparación de alérgenos; no representa una nueva ejecución ni una regla vigente adicional. | `031f7d1f1ef7f2ab6f77a0a98368405624ecf063317ec1d595b4c28a041023b4` |
