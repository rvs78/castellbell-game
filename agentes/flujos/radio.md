# Canciones de la radio

1. Copia el MP3 en `public/music/`: 128 kbps, menos de 5 MB, nombre en minúsculas y con guiones.
2. Añádelo a su emisora en `public/music/playlist.json`:
   ```json
   { "file": "rumba-de-la-cova.mp3", "title": "Rumba de La Cova", "artist": "Los del Borràs" }
   ```
3. `npm run prueba -- cabina`, y escúchala en el coche y en un bar.

Solo canciones del autor con derecho a publicarse. Las emisoras vacías suenan con música generada por código.
