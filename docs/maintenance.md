# Automatización de mantenimiento

El workflow `.github/workflows/maintenance.yml` ejecuta las pruebas Angular, las del receptor y la compilación al subir cambios relevantes a developer y en pull requests. No despliega ni modifica contenido.

### Comprobación y publicación manual

Con las dependencias instaladas mediante `npm ci` y Chrome disponible, `npm run verify:pages` reproduce la secuencia de CI. Comprueba el proceso de publicación, ejecuta Angular y el receptor, compila una vez y revisa el resultado. Un error detiene la secuencia y devuelve un código distinto de cero.

Para ensayar, usa `npm run rehearse:pages`. Solo `npm run deploy:pages` realiza la publicación real. Cada orden ejecuta sus propias comprobaciones y construye en una carpeta nueva `dist/pages-*/browser`. Se compara la huella SHA-256 de las rutas y contenidos antes y después de revisar los archivos. Si coincide, se entrega esa misma carpeta al publicador con `--no-notfound`. En el ensayo se añade `--dry-run`. La carpeta y su huella quedan disponibles para revisión. El comando admite también `npm run deploy:pages -- --dry-run` para ensayar y rechaza otros parámetros adicionales.

El despliegue usa la copia de trabajo local, incluidos sus cambios sin confirmar. Revisa rama, cambios e identidad Git antes de decidir publicar. El resultado previo de CI o de un ensayo no se reutiliza como autorización. Los controles se aplican al comando del proyecto y no impiden subidas directas a `gh-pages` por otros medios.

### Navegación en Chrome

Las órdenes `verify:pages`, `rehearse:pages` y `deploy:pages` ejecutan cinco recorridos con Playwright Core sobre la misma carpeta que superó el control estático, antes de comparar la huella final. Usa Chrome instalado o define `CHROME_BIN` con la ruta al ejecutable. Para repetir solo estos recorridos sobre la salida estándar, ejecuta `npm run build:pages` y después `npm run smoke:pages`.

- Escritorio. Llegar al buscador con Tab, escribir San Fernando, elegir la sugerencia con Tab e Intro y recargar la dirección de la guía. Se comprueba el contorno de foco tanto al escribir como al elegir.
- Móvil emulado. Abrir Destinos con el teclado, comprobar el nombre del botón de cierre, el foco dentro del diálogo con Mayús+Tab y Tab y su regreso al disparador con Escape. Volver a abrir con un toque y navegar hasta San Fernando.
- En ambos recorridos se abre Gastronomía, se comprueba la incompatibilidad de los churros con el filtro de gluten, se combina con la dieta vegana y se contrasta el resumen con las fichas. Al limpiar, debe recuperarse el orden inicial.
- Comprobar el aviso de guía en preparación de Nueva York y el regreso desde una dirección desconocida con y sin JavaScript. Cuando se publique Nueva York, elegir otro destino registrado sin guía para esta prueba.

En alfa, repetir la búsqueda y la navegación móvil en un dispositivo real y con lector de pantalla. Confirmar que se anuncia el destino, que se distingue el foco y que el menú se puede cerrar sin perder el contexto. Registrar cualquier bloqueo antes de publicar.

El servidor temporal solo escucha en `127.0.0.1` y reproduce directorios y respuestas 404 a partir de archivos compilados. Los contextos de prueba bloquean peticiones externas y escrituras de red. No se envían formularios ni eventos de medición. La emulación no sustituye la revisión en dispositivos reales ni comprueba el estado HTTP de GitHub Pages en producción. Si falla un recorrido, el proceso se detiene antes de invocar el publicador.

### Regresión visual

Después de los recorridos, `verify:pages`, `rehearse:pages` y `deploy:pages` ejecutan el control visual sobre la misma compilación. Para repetirlo por separado usa `npm run visual:pages` después de `npm run build:pages`. Si falla, la publicación se detiene.

Chrome emula 360 × 800, 390 × 844, 768 × 1024 y 1366 × 768. Se comprueban los límites y la posición de elementos de portada, guía de San Fernando y 404, la distribución de filtros y las filas y columnas de fichas de Gastronomía. Una prueba adicional introduce en el navegador tres defectos temporales para confirmar que los detectores funcionan.

Las imágenes remotas se simulan en memoria. Se mide el círculo de la primera foto de una ficha en los píxeles de la captura para detectar deformaciones. El control compara medidas concretas con tolerancias, sin exigir coincidencia de cada píxel de la página. Las fuentes e iconos externos pueden verse distintos en las capturas. La calidad y disponibilidad de las fotos reales requieren revisión aparte.

Abre `test-results/pages-visual/index.html` para revisar las capturas de la última ejecución. En el recorte de los filtros se ocultan temporalmente la cabecera y el botón flotante. En Actions, el artefacto `pages-visual` conserva las capturas disponibles durante siete días, incluso si una comprobación falla. La galería queda fuera de la carpeta de publicación.

Ante un fallo, revisa la resolución, la medida indicada y la captura correspondiente. Si hay un cambio de diseño intencionado, contrasta los cuatro tamaños antes de modificar las referencias de `scripts/visual-pages.mjs`. Las pruebas nunca actualizan automáticamente esas referencias.

### Archivos generados

El último paso de `npm run build:pages` comprueba la salida de `dist/aventourarte/browser` antes de que `deploy:pages` invoque al publicador. Para repetir solo estas pruebas sobre una compilación recién generada, ejecuta `node --test scripts/check-pages-404.mjs scripts/check-pages-output.mjs`.

El generador toma las rutas activas de `GUIDE_REGISTRY`. El control compara el directorio, los títulos, los enlaces y los metadatos publicados con el catálogo SEO. También verifica la página 404, la configuración `--no-notfound`, la base pública, los recursos locales enlazados en el HTML, las referencias `url(...)` de hojas CSS y las rutas literales `assets/` de los bundles JavaScript. Distingue mayúsculas incluso en Windows. Las pruebas negativas alteran copias en memoria. Si fallan, revisa la ruta indicada y corrige el origen antes de recompilar.

El control se limita a la salida publicada. No descarga imágenes externas, no ejecuta la aplicación ni resuelve rutas construidas dinámicamente. Los destinos en preparación no requieren una página estática. Dos entradas del menú pueden compartir una misma guía.

Los lunes a las 08:17 UTC comprueba también las rutas públicas de todas las guías del registro, el contenido mínimo de la política y CORS del receptor para origen permitido y ajeno. Solo usa GET y OPTIONS: no crea tickets ni contamina Umami. Conserva un informe JSON como artefacto durante 30 días. Esta comprobación no verifica todos los enlaces externos ni los datos editoriales, ni sustituye revisar los resultados del navegador.

El día 23 de cada mes a las 08:23 UTC crea una incidencia pública de revisión mensual con lista de control. Evita duplicarla aunque se vuelva a ejecutar y aunque se haya cerrado. No copia información de Notion, mensajes, correos o credenciales. Notion conserva la tarea y el procedimiento privado; esta automatización no crea tareas en Notion ni elimina datos personales.

GitHub ejecuta los cron sobre la rama predeterminada (developer); puede retrasarlos y desactivarlos por inactividad prolongada del repositorio público. Los avisos dependen de las preferencias de notificaciones de GitHub: seguir el repositorio y revisar Actions/Issues. No se ha contratado un servicio de alertas ni garantizado entrega de correo.

En Actions se puede ejecutar manualmente el workflow; la opción mensual es desactivada por defecto. No necesita secretos adicionales. Solo el trabajo mensual tiene permiso para crear incidencias, mediante el token temporal de GitHub. Una integración mensual con la base de tareas de Notion requeriría una credencial privada separada y acceso a esa base: no ampliar la conexión de avisos sin revisar permisos.

Siguen siendo humanos: responder solicitudes, decidir sobre avisos, anonimizar/eliminar datos y copias, confirmar hechos y derechos de fotos. Un futuro borrado automático necesita fecha de cierre fiable, simulación, revisión y permisos específicos antes de activarlo.
