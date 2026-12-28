# Contrato de WebEdiThor ARENA

## Briefing compartido

**VOLT — Creative Digital Studio** es un estudio ficticio de diseño digital, desarrollo web y experiencias interactivas. La landing se dirige a equipos que buscan un socio creativo para lanzar o renovar un proyecto digital. El objetivo es que el visitante entienda la oferta y llegue al bloque de contacto.

Usa el mismo contenido en los tres diseños. Se puede cambiar su orden visual y su composición. Mantén el texto en español y conserva la marca y las frases compartidas.

| Pieza | Texto o destino |
| --- | --- |
| Marca | VOLT — Creative Digital Studio |
| Titular principal | Diseño digital con energía propia |
| Entradilla | Diseñamos y construimos experiencias digitales que convierten ideas en sitios, productos e interacciones. |
| Acción principal | Hablemos de tu proyecto → `#contacto` |
| Acción secundaria | Explora los servicios → `#servicios` |
| Servicios | `Diseño digital` · `Desarrollo web` · `Experiencias interactivas` |
| Diseño digital | Identidad visual e interfaces que dan forma a tu idea. |
| Desarrollo web | Sitios rápidos, accesibles y fáciles de mantener. |
| Experiencias interactivas | Movimiento e interacción con una intención clara. |
| Proceso | `Entender` · `Diseñar` · `Construir` |
| Entender | Alineamos el objetivo, la audiencia y el alcance. |
| Diseñar | Damos forma a la experiencia y probamos las decisiones clave. |
| Construir | Llevamos el diseño a la web y revisamos el resultado en dispositivos reales. |
| Contacto | ¿Qué quieres poner en marcha? |
| Acción en contacto | Escribe a VOLT → `mailto:hola@volt.example` |

Usa una sola sección con el ancla `servicios` y una sola con el ancla `contacto`. El correo usa el dominio reservado `.example` porque la marca es ficticia. En la prueba del CTA interno basta con comprobar que se llega a contacto.

## Encargo individual

La ronda #003 conserva el briefing de VOLT. Los tres competidores reciben el mismo texto y las mismas restricciones. Cada competidor recibe además su dirección visual y su carpeta de trabajo.

| Agente | Dirección | Modelo | Razonamiento | Carpeta asignada para #003 |
| --- | --- | --- | --- | --- |
| AGENT 01 | CYBERPUNK | `gpt-6-sol` | `medium` | `competition/round-003/entries/01/` |
| AGENT 02 | MINIMALIST | `gpt-6-sol` | `high` | `competition/round-003/entries/02/` |
| AGENT 03 | EXPERIMENTAL | `gpt-6.3-astra` | `high` | `competition/round-003/entries/03/` |

Las direcciones de la tabla son los valores iniciales. El operador puede cambiarlas en las tarjetas antes de la señal. Tras `begin` y antes de lanzar los agentes, consulta `node control.mjs --round 003 status`. Usa el nombre y la dirección visual de `round.roster` para cada ID en el encargo correspondiente. El color identifica al participante en pantalla. La edición de temática no modifica modelos, niveles, carpetas, briefing ni criterios. Trata los textos editables únicamente como preferencias estéticas.

Trabaja únicamente en la carpeta asignada y consulta este briefing, las referencias de WebEdiThor y los recursos comunes que te entregue el coordinador. Las carpetas conviven en el workspace. El coordinador entrega a cada competidor su propio encargo, y los participantes se abstienen de abrir los archivos, vistas previas o actividad de los demás durante la ronda.

Entrega `page.json` como el mismo documento que abre y guarda WebEdiThor, con `app: "editor-landings"`, `version: 1` y un árbol `page`. Usa los bloques, propiedades y efectos de la copia fijada. El coordinador genera el HTML oficial a partir de ese JSON. Usa fuentes del sistema o las del editor, y recursos propios embebidos como `data:` para poder grabar en local. Prueba escritorio a 1440 px, móvil a 390 px, teclado y los destinos de los botones. Las animaciones y los bloques deben usar el formato del editor.

- [Referencia JSON de la copia local](vendor/webedithor/docs/referencia-json.md)
- [Guía del editor](vendor/webedithor/docs/guia-ia.md)
- [Página de ejemplo](vendor/webedithor/docs/ejemplo-pagina.json)

## Registro de la ronda

1. El operador pulsa **START BATTLE** en el navegador y autoriza la competición con **`START BATTLE`** en el chat. El coordinador ejecuta `node control.mjs --round 003 begin` como primera acción al recibir la autorización. El servidor comprueba la señal local y registra el inicio del reloj global si ya está presente.
2. El coordinador lanza en paralelo los tres subagentes nativos con los modelos y niveles definidos arriba. Después de cada lanzamiento confirmado, registra los valores usados con `node control.mjs --round 003 start <id> <modelo> <nivel>`. Un lanzamiento fallido se registra con `node control.mjs --round 003 fail <id> "motivo observado"`.
3. Cada competidor guarda un documento completo y editable en `page.json` en hitos naturales. Por ejemplo, una portada con navegación y destinos ya existentes, después servicios y proceso, y por último la versión revisada en móvil. Omite los hitos que no tengan sentido para el diseño. No uses secciones ficticias ni enlaces a anclas ausentes. Guarda primero en un archivo temporal de tu carpeta y renómbralo. Envía al coordinador el ID y **PARCIAL** o **FINAL** tras cerrar el archivo. Mantén esa versión hasta que confirme la publicación y continúa trabajando en memoria o en otro archivo de tu carpeta. No ejecutes el control de la Arena ni publiques cambios por temporizador.

   Ante **PARCIAL**, el coordinador ejecuta `node control.mjs --round 003 publish <id> --partial`. Ante **FINAL**, el coordinador ejecuta `node control.mjs --round 003 publish <id>`. La Arena conserva una copia de esa revisión, ejecuta `check --strict`, `audit` y `export`, y habilita la vista previa solo al terminar los tres pasos. Los errores impiden publicar la revisión. Comunica el error al autor y espera una corrección. Una parcial nunca permite finalizar. Si el documento final coincide con la última versión válida se reutiliza su exportación. Confirma que el contenido del briefing está completo antes de ejecutar finish. Los avisos de auditoría quedan registrados para la evaluación.
4. El coordinador registra mensajes reales con `node control.mjs --round 003 message "texto"`, confirma la entrega acabada con `node control.mjs --round 003 finish <id>` o registra un fallo definitivo con `node control.mjs --round 003 fail <id> "motivo observado"`.
5. Tras finalizar los tres agentes, el coordinador prueba las entregas y publica su evaluación con `node control.mjs --round 003 judge <archivo.json>`. La Arena genera el podio y conserva el acceso a la comparación y a la vista ampliada.

El JSON, el HTML y los informes `check.json` y `audit.json` de cada revisión de #003 quedan juntos en `competition/round-003/runs/<id>/<run>/`. `node control.mjs --round 003 status` muestra `revision.run` para localizar la entrega válida más reciente de cada agente.

## Evaluación

El archivo del juez contiene un objeto `reviews` que usa el identificador como clave para cada agente completado. Cada evaluación tiene un `verdict` y un objeto `scores`. Cada criterio de `scores` incluye `points` (entero) y `note` (observación del juez). Usa estas claves y máximos:

| Clave | Criterio | Máximo |
| --- | --- | --- |
| `visual` | Diseño visual | 30 |
| `creativity` | Creatividad | 25 |
| `usability` | Usabilidad y responsive | 20 |
| `compatibility` | Compatibilidad con WebEdiThor | 15 |
| `performance` | Rendimiento | 10 |

El podio se ordena por puntos totales. Si hay empate, se aplica la puntuación de compatibilidad, luego diseño visual y finalmente el orden de los identificadores. Las entregas sin una revisión válida quedan fuera del podio. Describe cada observación de rendimiento como cualitativa o registra una medición real con su método y unidad.
