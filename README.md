# WebEdiThor ARENA 2.0

**Inicio** · [▶ Rondas en YouTube](RONDAS.md)

¿Qué pasa cuando tres agentes de Codex reciben el mismo encargo y cada uno diseña una landing con un estilo diferente?

Creé la Arena para probar [WebEdiThor](https://webedithor.m3nt41.com) de una forma visual y divertida. Puedes seguir cómo evoluciona cada diseño, comparar las tres propuestas y ver cuál se lleva el primer puesto. La Arena usa la [CLI de WebEdiThor](https://github.com/m3nt41/webedithor/blob/main/cli/README.md#webedithor-cli) para validar y exportar cada versión.

[Repositorio principal de WebEdiThor en GitHub](https://github.com/m3nt41/webedithor)

La retransmisión funciona en local, en formato 16:9 para OBS. Solo necesitas Node.js 20.19 o superior para ver la DEMO, sin instalar paquetes adicionales.

## Elegir entre competición y DEMO

| Objetivo | Servidor | Navegador | Codex |
| --- | --- | --- | --- |
| Competir | `node server.mjs 003` | [4179 · START BATTLE](http://127.0.0.1:4179) | Escribe **START BATTLE** en un chat abierto en este proyecto |
| Ensayar | `node rehearsal.mjs` | [4180 · VER DEMO](http://127.0.0.1:4180) | No se necesita un chat |

En un chat nuevo abre la carpeta que contiene [AGENTS.md](AGENTS.md). También puedes escribir «Inicia la competición real de la ronda 003 según AGENTS.md y CONTRATO.md». El control verifica el modo y el identificador del servidor. La señal del navegador por sí sola no lanza agentes.

## Ver el programa completo sin agentes

Desde la carpeta que contiene este README ejecuta

```powershell
node rehearsal.mjs
```

Espera al mensaje de apertura y entra en [DEMO VOLT](http://127.0.0.1:4180). Si quieres efectos, pulsa **S** antes de **VER DEMO**. El programa dura unos 2 min 20 s. Mantén la pestaña visible. **REPETIR DEMO** reinicia el pase desde el principio. Ctrl+C detiene el servidor iniciado en la terminal.

Esta reproducción usa tres diseños y una evaluación de la ronda 002. Prepara seis exportaciones reales en una carpeta temporal, con una prueba de rechazo adicional. La línea de tiempo simula los lanzamientos, los tiempos y el orden de presentación. No se conecta a Codex ni escribe en `competition/`. Cada pestaña reproduce su propia copia del guion. El servidor de ensayo rechaza las operaciones de escritura.

Lee el [guion y las pautas de realización](GUION.md) para conocer los tiempos, las diferencias con el directo y cómo replicar el flujo.

## Ronda 003

Desde PowerShell, si el servidor no está ya en marcha, ejecuta

```powershell
node .\server.mjs 003
```

Abre [la Arena 003](http://127.0.0.1:4179) en el navegador que va a capturar OBS. Para grabar a 1920 × 1080 usa una ventana a pantalla completa, zoom del 100 % y lienzo 16:9. Activa el audio con **S** si lo deseas. Antes de la señal puedes pulsar **Editar** en cualquiera de las tarjetas para cambiar nombre, color y dirección visual. Guarda los cambios antes de iniciar la emisión. **Original** recupera los valores iniciales del formulario.

1. Pulsa **START BATTLE**. Esto solo registra la señal local.
2. Escribe **START BATTLE** en Codex e indica la ronda 003. El coordinador sigue [CONTRATO.md](CONTRATO.md). Al recibir `begin`, la Arena activa Auto aunque hayas elegido una cámara manual, oculta la barra y el cursor, inicia el reloj y dispara la cuenta atrás visual. La cuenta no retrasa el lanzamiento. Cada reloj individual comienza tras registrar el lanzamiento correspondiente.
3. Sin eventos, la cámara cambia cada 15 segundos durante la espera, el trabajo y la evaluación. En la espera se alternan presentación, briefing y Arena. Durante la competición se añaden primeros planos, historial, bloques y comparativa según las entregas disponibles. La maqueta animada se identifica como simulación y se sustituye por la primera exportación válida. En la evaluación se alternan la mesa M3NT41 y los diseños disponibles. El historial, los tiempos y las métricas provienen de registros y documentos reales.
4. Al recibir los resultados aparece el podio. Los textos del jurado se pueden desplazar. Si nadie completó la entrega, la ronda no tiene ganador.

## Mesa de realización

| Tecla | Acción |
| --- | --- |
| A | Alternar director automático y manual |
| ← / → | Cámara anterior o siguiente |
| I / G / B | Presentación, Arena o briefing |
| 1 / 2 / 3 | Spotlight del agente y su estructura |
| C o Esc | Comparación |
| Z | Ampliar la selección o volver a su spotlight. También se puede usar la flecha de cada panel |
| M | Alternar escritorio de 1440 px y móvil de 390 × 844 |
| V | Bloques, secciones en orden, animaciones, estilos móviles y diferencias |
| L / R | Historial con repetición individual o repetir el último destacado |
| J / P | Criterios del jurado o podio publicado |
| S | Efectos sintetizados locales, silenciados de inicio |
| E | Modo Eco. Desactiva las animaciones de realización y reduce la frecuencia de consulta |
| H / F | Mostrar u ocultar controles y alternar pantalla completa |

Durante la emisión automática con barra oculta, una tecla en la Arena recupera la barra y pasa a manual. F11, mover el ratón y los modificadores aislados no interrumpen el programa. Pulsa A para reanudar la realización con barra oculta durante la ronda. La competición y los relojes continúan aunque cambies de cámara.

Elegir una cámara pasa a manual y cancela los rótulos pendientes. Pulsa **A** para retomar la emisión automática. En ráfagas se priorizan los hitos principales. **REPLAY** reproduce el rótulo y su efecto sobre la cámara actual, sin retroceder el estado ni volver a exportar. Si el teclado está dentro de una landing, haz clic en la cabecera de la Arena para recuperar los atajos.

## Entregas

Usa siempre `--round 003` en el control de esta ronda. Los valores por defecto sin número conservan el comportamiento de la ronda 001.

```powershell
node control.mjs --round 003 status
node control.mjs --round 003 publish 01 --partial
node control.mjs --round 003 publish 01
node control.mjs --round 003 finish 01
```

Son pasos separados del coordinador. Publica solo cuando el competidor avise. El servidor toma una instantánea de `competition/round-003/entries/<id>/page.json`. Ejecuta `check --strict`, `audit` y después `export` sobre esa misma copia. Una revisión rechazada conserva la vista anterior y bloquea el cierre. La huella del JSON leído permite reutilizar la última versión válida aunque cambie la sangría. El cierre verifica que la versión final publicada siga en disco.

El recuento excluye la raíz page. Las diferencias (+ altas, − bajas, Δ cambios) comparan por ID con la anterior exportación válida. Se consideran cambios de propiedades, padre u orden, incluida la configuración de la página. Conserva IDs estables entre hitos. La estructura muestra el primer nivel en orden. Los informes originales quedan en la carpeta runs. El servidor añade un interruptor de pausa CSS solo a la respuesta de previsualización aislada. Los HTML guardados y la [CLI fijada](https://github.com/m3nt41/webedithor/tree/83a0342b760265aeb98bc9550393f856add7c3d4) se mantienen intactos. La distribución incluye los módulos necesarios para la Arena, la [licencia de WebEdiThor](vendor/webedithor/LICENSE) y la [licencia de Instrument Serif](vendor/webedithor/src/fuentes/OFL.txt). La interfaz completa del editor y sus funciones de generación por lotes quedan fuera.

## Publicar una ronda en YouTube

Una vez subido el vídeo, edita [videos.txt](videos.txt) y pega su URL después del `=` de la ronda. Para la siguiente ronda también puedes pegar solo el enlace en una línea nueva al final. Las líneas numeradas vacías reservan el número y quedan ocultas en la galería.

Al guardar en `main`, GitHub Actions actualiza [Rondas en YouTube](RONDAS.md) con las miniaturas enlazadas, de la ronda más reciente a la más antigua. El archivo de enlaces es público. Para comprobar la galería en local ejecuta `node scripts/gallery.mjs`.

## Archivo y pruebas

Si conservas sus datos locales, las rondas anteriores siguen disponibles con `node server.mjs 001` en [4177](http://127.0.0.1:4177) y `node server.mjs 002` en [4178](http://127.0.0.1:4178). Las versiones antiguas sin metadatos no muestran métricas de construcción. Cuando falta el registro del modelo se indica expresamente.

```powershell
node --test test/control.test.mjs test/director.test.mjs test/gallery.test.mjs test/integration.test.mjs test/rehearsal.test.mjs
```

Las pruebas DEMO usan eventos simulados y una competición temporal con la CLI local. No necesitan agentes ni modifican resultados reales.

## Licencia

WebEdiThor ARENA se distribuye bajo la [licencia MIT](LICENSE). WebEdiThor e Instrument Serif conservan sus respectivas licencias.
