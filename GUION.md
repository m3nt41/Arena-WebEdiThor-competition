# VOLT · Guion de realización

Tres agentes reciben el mismo encargo de WebEdiThor. Cambia la dirección artística. El espectador ve qué propone cada diseño, cómo cambia y por qué gana.

## Pase DEMO

Ejecuta `node rehearsal.mjs` desde la raíz de la Arena. Abre [la emisión local](http://127.0.0.1:4180), ajusta el sonido con **S**, usa **F11** en un navegador compatible y pulsa **VER DEMO**. No hace falta escribir nada en Codex.

Los tiempos de esta tabla parten del clic. El reloj deportivo empieza 16 segundos después. Los modelos en pantalla son los asignados a la ronda de referencia. Los tiempos de diseño y las versiones parciales están preparados para esta demostración y no sirven para medir el rendimiento de los modelos.

| Desde | Cámara y acción | Qué mostrar |
| --- | --- | --- |
| 00:00 | Presentación | Identidad, colores y modelos de los tres participantes. |
| 00:05 | Briefing | VOLT quiere convertir visitas en contactos. Mismo contenido para todos. |
| 00:12 | Arena | Maquetas en movimiento con el rótulo de simulación. |
| 00:16 | Cuenta atrás | 3, 2, 1 y BATTLE START. Se activan los relojes de ejemplo. |
| 00:27 | Rechazo | Una propiedad inválida en una copia de Minimalist provoca VALIDATION FAILED. |
| 00:31 | Cyberpunk | FIRST BLOOD al presentar la primera exportación válida. |
| 00:39 y 00:47 | Experimental y Minimalist | Nuevas V1 válidas. El diseño rechazado ya está corregido. |
| 00:55 | Comparación | Las tres portadas antes de incorporar el arte principal. |
| 01:01 | Historial | Secuencia de comprobaciones y exportaciones. |
| 01:07, 01:15 y 01:23 | Primeros planos | Llegan las V2 de Cyberpunk, Minimalist y Experimental con las ilustraciones. |
| 01:31 | Construcción | Estructura y diferencias de bloques entre V1 y V2. |
| 01:38 | Móvil | Las tres landings a 390 px de ancho. |
| 01:45, 01:49 y 01:53 | Cierre | DESIGN COMPLETE para cada agente y ALL AGENTS FINISHED. |
| 01:55 | Mesa M3NT41 | Las tres siluetas presentan los criterios. Las figuras son parte de la puesta en escena. |
| 02:03 | Comparación final | Las tres portadas completas en escritorio. |
| 02:10 | Jurado | Regreso a la mesa antes de revelar el resultado. |
| 02:17 | WINNER | Podio con la evaluación archivada. El plano queda fijo al terminar el rótulo. |

## Cómo funciona el directo

1. Inicia `node server.mjs 003`. Abre [la Arena real](http://127.0.0.1:4179). Comprueba que muestra PREVIA. Edita las temáticas antes de pedir la salida. Prepara OBS a 1920 × 1080 y verifica el audio.
2. El operador pulsa **START BATTLE** y autoriza la ronda en Codex. El servidor web solo registra la señal. El coordinador sigue el [contrato](CONTRATO.md), registra `begin`, consulta el reparto efectivo y lanza los agentes con sus herramientas. Comprueba antes de grabar que tu entorno admite los modelos y niveles de [la configuración](lib/rounds.mjs).
3. Cada agente avisa al guardar un hito completo. El coordinador publica con `--partial` y después sin esa opción para la entrega final. Conserva los identificadores de los bloques. Si falla una publicación, comunica el diagnóstico al autor. La vista anterior sigue en pantalla.
4. En Auto, los hitos deciden la cámara. Tras unos 15 segundos sin eventos, el director alterna briefing, Arena, agentes, construcción, comparación e historial según la información disponible. La agenda de la DEMO no fija plazos ni fuerza errores o cambios de dispositivo en una competición real.
5. La mesa aparece al terminar los tres participantes. El coordinador revisa las entregas, documenta las notas y registra la evaluación. El servidor calcula los puestos con la rúbrica del contrato. La realización muestra el resultado.
6. Para intervenir pulsa una tecla en la Arena. F11 y el movimiento del ratón mantienen la emisión automática. **A** devuelve el control al director. **L** y **R** permiten revisar los destacados. Consulta la [tabla de controles](README.md#mesa-de-realización).

## Replicar o preparar otra edición

- Los ejemplos que usa el ensayo están en `demo/`. Los tres JSON de página y la evaluación proceden del archivo local de VOLT. El montaje de V1 omite la ilustración de portada y conserva los destinos de navegación. Las V2 usan las páginas completas.
- Para variar el montaje, edita los segundos y las cámaras en `lib/rehearsal.mjs`. Si sustituyes las páginas, adapta la selección del bloque de portada y la evaluación. Revisa también el briefing visual, los textos del contrato y el reparto de modelos.
- Para una nueva ronda real, configura un ID, un puerto libre y un directorio nuevo en `lib/rounds.mjs`. Usa el mismo ID en el servidor, en el contrato y en todas las órdenes de control. Conserva los archivos de rondas ya celebradas.
- Antes de distribuir el proyecto, prueba desde una copia sin `competition/`. Incluye los archivos de ejecución de `vendor/` con sus licencias y conserva la [licencia MIT de la Arena](LICENSE). Revisa las imágenes embebidas y los veredictos de ejemplo. Mantén fuera del repositorio las entregas privadas, los registros locales y cualquier credencial. El [README](README.md) incluye la orden de pruebas.
