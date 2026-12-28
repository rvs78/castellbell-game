# Canciones de la radio y tema de la intro

1. Deja los originales en `public/audios/` (Git no los sube). Para elegir emisora, usa subcarpetas con su identificador: `bauma`, `llobregat` o `festa`. Lo que esté suelto se reparte entre las tres.
2. El tema de la portada es el archivo que lleve «theme», «bso» o «intro» en el nombre. Solo uno.
3. `npm run audios` los comprime (96 kbps la radio, 128 el tema), iguala su volumen, quita metadatos y los apunta en `public/music/playlist.json`. Necesita ffmpeg; en Windows, `winget install Gyan.FFmpeg`. Otra carpeta: `npm run audios -- "ruta"`.
4. Revisa títulos y emisoras en `playlist.json`. Al repetir la orden se conserva lo que hayas corregido. `artist` es opcional:
   ```json
   { "file": "rumba-de-la-cova.mp3", "title": "Rumba de La Cova", "artist": "Los del Borràs" }
   ```
5. `npm run prueba -- intro cabina`, y escúchalas en el coche.
6. Sube solo `public/music/`.

Los navegadores no permiten sonido antes del primer toque: el tema empieza entonces. Se puede silenciar y se apaga al salir a la calle (`src/audio/intro.ts`).

Solo canciones del autor con derecho a publicarse. Las emisoras vacías suenan con música generada por código.
