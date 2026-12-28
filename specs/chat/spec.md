# Chat entre jugadores: especificación

**Para quién:** quien juega y quiere hablar con las personas conectadas en ese momento. Puede haber menores: la seguridad va por delante de las funciones.

## Recorridos
1. Toco el globo junto al minimapa, leo las condiciones, elijo un apodo y entro.
2. Escribo o toco una frase rápida y me leen las personas conectadas.
3. Veo quién está. Silencio a quien me molesta o denuncio un mensaje.
4. Cierro el panel y sigo jugando; el globo cuenta lo que no he leído.
5. Salgo del todo y se borra mi apodo del dispositivo.

## Requisitos
- **Apagado** hasta que cada persona lo activa. Antes no se abre ninguna conexión.
- Sin registro: solo un apodo de 3 a 16 caracteres, distinto de los presentes.
- Mensajes de hasta 200 caracteres y uno cada tres segundos.
- El **servidor** rechaza insultos, enlaces, correos, cuentas de redes y teléfonos, también disfrazados. El juego avisa antes cuando puede.
- Silenciar es inmediato, local e invisible para la otra persona.
- Tres denuncias de personas distintas silencian diez minutos.
- **Sin historial.** Solo se guardan los mensajes denunciados, con su apodo, durante siete días. No se guarda la IP.
- Si el servidor falla o se agota el plan gratuito, el juego sigue igual.
- Se usa con teclado, en vertical y en horizontal; los mensajes nuevos se anuncian a lectores de pantalla.

## Posibilidades de interacción estudiadas

| Idea | Decisión |
|---|---|
| Ver quién está y hablar | Primera versión |
| Frases rápidas | Primera versión |
| Invitar a una partida de pádel o petanca | Después: exige sincronizar partidas |
| Ver a otras personas en el mapa | Después: multiplica los mensajes por unas veinte veces y revela por dónde se mueve cada cual |
| Mensajes privados, imágenes o voz | **Descartado**: no se pueden moderar y puede haber menores |

## Fuera de alcance
Moderación humana en directo, varias salas, cuentas y traducción.
