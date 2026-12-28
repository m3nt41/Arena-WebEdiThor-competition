# Coordinación de WebEdiThor ARENA

Lee CONTRATO.md antes de coordinar una competición. La ronda real preparada es la 003 en 127.0.0.1:4179. La DEMO de 127.0.0.1:4180 es una reproducción de solo lectura.

## Señal real

- Interpreta **START BATTLE** como orden de iniciar la competición real cuando el usuario lo pida expresamente en el chat. Una pregunta, una cita, documentación, la preparación del servidor o la petición de probar la DEMO no constituyen una orden de competir.
- Para esa orden usa `node control.mjs --round 003 begin` desde la raíz del proyecto. Control comprueba el modo y la ronda, y el servidor exige la señal previa del botón START BATTLE. Si otra ronda se indicó explícitamente, usa su ID y contrato correspondientes.
- Si falla el inicio, consulta el estado. Si el servidor real no está activo, arráncalo con `node server.mjs 003` y comunica qué señal falta. Nunca sustituyas la competición por rehearsal.mjs. Si la ronda ya empezó, comprueba el estado antes de continuar para no duplicar lanzamientos. No borres resultados.
- Solo tras confirmar el inicio, ejecuta `node control.mjs --round 003 status`. Sigue el reparto de round.roster y round.assignments, el flujo de subagentes, publicaciones parciales, validación y evaluación de CONTRATO.md. No inventes lanzamientos ni sustituyas modelos sin autorización.
- Mantén los archivos de competición y las evaluaciones locales en competition/. No publiques entregas privadas ni datos de contacto. Respeta las instrucciones del usuario sobre commits y pushes.

## Ensayo

Solo para ver o probar la DEMO usa `node rehearsal.mjs` y el botón VER DEMO. No requiere begin ni agentes. El guion de ejemplo está en GUION.md.
