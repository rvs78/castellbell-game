# Revisar una calle y sus efectos

Trabaja en una rama desde el mapa vigente. Usa las [reglas de grabación](grabar.md) para nuevas referencias. Las imágenes se quedan en `capturas/` y `referencias/`, fuera del índice de Git y del directorio público. No incrustes fotografías en el juego. La fuente geométrica son Catastro, ICGC y los datos de vía existentes.

## Del vídeo a la revisión

Con Python 3, OpenCV y NumPy instalados, desde la raíz y con Vite en marcha en otra terminal:

```sh
python tools/referencias/fotogramas.py <carpeta_de_vídeos> tramo-01 --propios --intervalo 4 --todas
node tools/play.mjs capturas/revision tools/referencias/inventario.mjs landscape
```

- **Solo grabaciones hechas por el autor en la calle.** `--propios` lo confirma. Un vídeo de la pantalla con Google Maps o Street View no sirve: mira una imagen de cada vídeo antes de extraer.
- El primer comando elige la vista más nítida entre tres por intervalo y escribe un lote nuevo. Sin `--todas`, descarta imágenes casi planas o repetidas. Con `--gpx` e `--inicio` añade la posición. Revisa manualmente los saltos y panorámicas. Los tiempos se estiman con la frecuencia media.
- Abre `referencias/tramo-01/indice.csv` y `capturas/inventario.json`. Busca por vía cercana, x, z, plantas y grupo. La vía más cercana puede ser la trasera. Una marca en MUROS solo indica intervención manual. Un grupo puede incluir varios cuerpos o edificios. Un desfase de base superior a 3 m merece revisión en laderas, sin corregir en masa.
- Anota tramo, edificio y observación en la copia privada del índice. Confirma los candidatos por forma y ancho en el mapa y con una segunda vista. Si hay dudas, deja el índice vacío. Confirma el local con el autor antes de rotularlo. Las observaciones no se importan automáticamente.
- Consulta [fachadas](fachada.md) y [mapa](mapa.md). Usa las huellas existentes sin reordenarlas. Para una calle nueva registra su módulo en `src/places/calles/index.ts`. Antes de modificar alturas comprueba que las colisiones partan de la misma cota.

## Doce comprobaciones de imagen

Desglose práctico de IMG-05 a IMG-09. El motor ya aplica los efectos por calidad. La revisión de una calle no necesita duplicar los sombreadores.

| Paso | Efecto | Dónde comparar |
|---|---|---|
| 1 | Suciedad procedural | Bajos y zócalos de filera de día, sin manchas repetidas |
| 2 | Normales de detalle | Ladrillo y pavimento próximos, media y alta |
| 3 | Rugosidad | Revoco y persianas con luz oblicua, media y alta |
| 4 | Oclusión | Encuentros entre balcones y fachada, sin halos |
| 5 | Penumbra | Barandillas y sombra lejana al atardecer, alta |
| 6 | Volumen cercano | Cornisas y bordillos al caminar, sin cambiar el suelo físico |
| 7 | Barniz | Coches en lacova, media y alta |
| 8 | Reflejo planar | riu y piscina en alta, revisar orilla |
| 9 | Niebla y rayos | riu a primera hora, alta |
| 10 | Desenfoque | Conducir en alta con y sin el ajuste, comprobar interfaz |
| 11 | Halos | Farolas a las 22 h, media y alta |
| 12 | Tonos AgX | Paños blancos de ponent a mediodía, las tres calidades |

Ejemplo en PowerShell. Usa carpetas distintas para la base y el cambio. Las vistas estáticas no prueban movimiento, tráfico, interacción ni rendimiento en móvil real.

```powershell
$env:SITIOS='ponent,blocs,filera,canto'
$env:HORAS='12,20,22'
foreach ($q in 0,1,2) {
  $env:CALIDAD="$q"
  node tools/play.mjs capturas/comparacion tools/efectos.mjs landscape
}
npm run prueba -- limites edificios aparcabicis mobiliario rendimiento
```

Para otros tramos agrega cámaras en `tools/efectos.mjs` en coordenadas del juego. En media el presupuesto es 220 llamadas y 500 mil triángulos. En alta son 350 y un millón. Contrasta los mismos puntos, hora y orientación. Si caduca el plazo de 120 s, ejecuta `node tools/play.mjs capturas/medidas tools/pruebas/rendimiento.mjs landscape` y lee el registro completo, incluidos FALLO y ERRORES.

## MAP-05 · 29/12/2026

- Tramo occidental de Joaquim Borràs. Los grupos 322 a 326 se resuelven como cinco casas escalonadas con bajo, pisos y ático. Las proporciones de huecos y materiales son aproximaciones. En el grupo 334 se conservan los cinco bloques de avinguda.ts. La base sigue el terreno de cada uno y las franjas rojas dejan visibles los vidrios.
- Queda contrastar el tramo completo de FAC-06 y el entorno de El Racó en FAC-02. Verificar sobre el terreno los accesos, cierres y recorridos de acera. No reasignar negocios por el aspecto de un escaparate.

## MAP-06 · 29/12/2026

Contraste de la entrega MAP-05 con fuentes libres: ortofoto y LiDAR del ICGC, Catastro y fotos de Mapillary de 2019.

| Elemento | Posición (x, z) | Fuente | Resultado |
|---|---|---|---|
| Cinco casas escalonadas, 322–326 | −440, −130 | Catastro, foto | Se mantienen |
| Bloques granates, 334, cada uno a su cota | −460, −180 | Relieve de 1 m, foto | Se mantienen |
| Edificio 711 | −458, −166 | LiDAR sin altura, ortofoto | Es patio: se mantiene |
| Escalinata, muretes, señal y solar vallado | −464, −165 | Foto | Se mantienen |
| Malla del bloque 715 | −438, −150 | Foto | Era negra, pasa a verde |
| Rejilla de desagüe | −534, −199 | Ninguna | Retirada |
| Pasos de peatones | De −560 a −211 | Ortofoto | Había 2; ahora 13, medidos |
| Tapias, verjas, pretil, banco y 16 plátanos | De −425 a −214 | Foto, ortofoto | Faltaban |
| Pista cubierta | −18, −314 | LiDAR (8 m), ortofoto | Faltaba |
| Dos pistas de pádel y tenis | −51, −314 | Ortofoto | El pádel estaba 70 m al sur |
| Módulos escolares y patio | −520, −310 | LiDAR (3 m), ortofoto | Faltaban |
| Laterales de la Bauma | 388, 725 | Fotos del autor, 30/12/2026 | Resuelto en FAC-09 |

Los edificios ausentes se buscan restando las huellas del mapa al modelo de alturas de `alturas.py`; los puentes y el arbolado denso dan falsos positivos.

## FAC-06 · 29/12/2026

| Elemento | Posición (x, z) | Fuente | Resultado |
|---|---|---|---|
| Hilera ocre, 624–643 | −510, −175 | Foto, Catastro | Estaba hundida tres metros y sin porches |
| El Refugi, 1086–1088 | −539, −206 | Rótulo en foto | Abre al porche de la esquina |
| Casas tras la esquina, 1083–1069 | −560, −225 | Foto | Modeladas |
| Granito negro 739, casa moderna 735–736 y blanca 733 | −390, −124 | Foto, ortofoto | Modeladas |
| Villa 757–758 y bloque de dos colores 761 | −355, −85 | Foto, LiDAR | Modelados |
| Local de la esquina, 774 | −303, −73 | Foto | Modelado sin rótulo: el nombre no se lee |
| Números 781 a 799 | −260, −66 | Foto parcial | Anchura y altura medidas; reparto de huecos aproximado |
| Casa de 16,6 × 12,7 m | −15, 95 | LiDAR (6,9 m), ortofoto | Faltaba; huecos aproximados |
| Dos naves | −545, −255 | LiDAR (5,4 y 2,7 m), ortofoto | Faltaban |

## FAC-07 · 29/12/2026

Manda lo que ha dicho el autor; las medidas salen de fuentes libres.

| Elemento | Posición (x, z) | Fuente | Resultado |
|---|---|---|---|
| Terraza de El Refugi | −516, −209 | Autor; ortofoto y LiDAR (9,2 × 3,8 m, techo a unos 3 m) | Cruzando la calle, con techo, tres mesas y seis sillas. Desplazada 1 m al sur porque el carril del mapa la pisaba. Materiales aproximados |
| Riera, 45-47 (edificios 29 y 28) | −103, −5 | Autor; directorio municipal | Comestibles y tabaco. Es el lugar `estanc`. Escaparate e interior aproximados |
| Peixos 92, 49 (edificio 27) | −125, −13 | Autor («a dos puertas»); tres directorios | El directorio municipal dice 42 y otro, 56. Escaparate e interior aproximados |
| Furgoneta de Peixos 92 | −119, −14 | Autor | Fija (`FIJOS`, en `suelo.ts`), sin matrícula y cerrada con llave. El modelo es una suposición |
| Academia de inglés, 60 (edificio 101) | −140, −31 | Autor; directorio municipal | Rótulo con el oficio |
| Pista cubierta | −18, −314 | Autor | Sin muretes laterales. Una grada de tres filas al oeste, de cara al campo; sus medidas son aproximadas |

## FAC-02 · 29/12/2026

| Elemento | Posición (x, z) | Fuente | Resultado |
|---|---|---|---|
| El Racó (edificio 144) | 12, −43 | Fotos libres de 2019 | Casa verde oliva; la puerta pasa al chaflán. Rótulo sin marcas de bebida |
| Garajes y nave blanca (143 y 145) | −13, −53 | Foto | Bajos de ladrillo y revoco; reparto aproximado |
| Casa salmón, tribunas y balcones (274, 277 y 291) | 8, −63 | Foto | Medianera gris a la vista |
| Bloque de terrazas y ascensor blanco (195 y 192) | 33, −56 | Foto | Terrazas corridas, tienda en el bajo |
| Bloque claro (200 a 205) | 38, −33 | Foto lateral | Los huecos quedaban tapados por los cuerpos salientes; escaparates aproximados |

## FAC-08 · 29/12/2026

| Elemento | Posición (x, z) | Fuente | Resultado |
|---|---|---|---|
| Correos, 80 (edificio 817) | −204, −53 | Panel en foto de 2019; dos directorios | Rótulo de texto, sin emblema |
| 82 y casa de la esquina del callejón (821 y 809) | −213, −56 | Foto | Estaban sin modelar; huecos altos aproximados |
| Tienda del final (edificio 774) | −307, −77 | Autor: calle siguiente al callejón; foto del local de la esquina | «Queviures». El edificio exacto es una deducción. Interior inventado |
| Tienda de ropa, hacia el 64 (edificio 106) | −154, −36 | Autor («sobre el 64») | Escaparate aproximado; vende lo mismo que la de l'Avinguda |
| Peluquería, 68 (edificio 109) | −168, −41 | Autor; rótulo en foto de 2019 | Ya estaba, numerada como 70. Corregidos los números hasta el 76 |
| 84, 86 y 88 (781, 783 y 785) | −240, −62 | Foto | Colores corregidos |
| Instituto | −498, −281 | Autor («IES Castellbell») | La web del centro lo llama «Institut Bages Sud». El rótulo dice «Institut · Castellbell i el Vilar» hasta que el autor elija |

La posición de las fotos de Mapillary se desvía entre 10 y 25 m en este tramo: empareja por forma y anchura, no por coordenada.

## VEH-01 · 30/12/2026

| Elemento | Fuente | Estado |
|---|---|---|
| Fila de la acera sur de Joaquim Borràs | Fotos libres de 2019 (Mapillary) | Aplicado; huecos y modelos, inventados |
| Avinguda de Catalunya, acera sur y tramo de Grau | Las mismas | Aplicado en línea; en la realidad parte es en batería |
| Camí del Puig, lado oeste | Las mismas | Aplicado |
| Paseo de Borràs (x de -560 a -110) | Las mismas | No hay coches aparcados: se deja vacío |

## FAC-09 · 30/12/2026

| Elemento | Fuente | Estado |
|---|---|---|
| Planta y altura (16 m) | Huella del mapa y LiDAR | Aplicado |
| Fachada hacia la plaza, torre al río, contrafuertes a la calle | Fotos del autor | Aplicado; antes la fachada estaba en la cabecera |
| Torre, rosetón, espadaña, portada, gabletes y pináculos | Fotos del autor | Aplicado |
| Cabecera y parte trasera | Sin foto | Aproximado |

Una de las seis fotos parece una captura de Street View. No se ha usado: lo aplicado se ve en las demás.

## FAC-10 · 30/12/2026

| Elemento | Posición (x, z) | Fuente | Resultado |
|---|---|---|---|
| Super Castellbell, 104 (edificio 774) | −304, −74 | Autor (esquina con Joan Valls); registro abierto de establecimientos de la Diputació de Barcelona | Confirma la deducción de FAC-08. Fachada, de fotos libres de 2019; rótulo de texto, sin copiar el real |
| Carrer de Joan Valls | −315, −70 | Autor | Calle sin nombre en OpenStreetMap |

El autor envió una captura de Street View solo para señalar el sitio: no se ha tomado nada de ella.

## FAC-12 · 30/12/2026

Fuentes. Alturas: LiDAR 2021-2023. Planta: ortofotos de 2016, 2018 y 2021 a 2025. Ambas del ICGC, CC BY 4.0. Aspecto: fotos libres de Mapillary (CC BY-SA 4.0), solo miradas y tomadas a unos 140 m; no se ha copiado ninguna al repositorio.

| Elemento | Posición (x, z) | Fuente | Resultado |
|---|---|---|---|
| Dirección, Carrer de la Bauma, 2 | 267, 894 | Registro abierto de establecimientos de la Diputació de Barcelona | Aplicado |
| Cota de la planta baja, 135,3 (edificios 1574, 1575 y 1576) | 268, 897 | LiDAR | Estaba en 139,1. Corregida, con el choque y el talud de detrás |
| Aleros y cumbreras de los tres cuerpos | 268, 899 | LiDAR | Aplicado. En el del nordeste, los dos faldones que se juntan son una lectura del relieve |
| Lado de la entrada, noroeste | 267, 894 | Ortofotos; Mapillary 369561021165456 | La puerta estaba en el hastial. Cuál de los huecos es la entrada es una deducción; la puerta es neutra |
| Ventanas, balcón con ménsulas, bajante, canalón, franja marrón y marquesina | 268, 894 | Mapillary 369561021165456, 475330103918627, 135040408569352 y 475073027156490 (24/11/2018) | Aplicado, con ±0,4 m. Barandilla y carpinterías, aproximadas |
| Rótulo «RESTAURANT» | 268, 893 | Mapillary 369561021165456 | Solo texto. «El Caliu», en texto liso junto a la puerta, es un añadido |
| Porche | 265, 890 | Las mismas; ortofotos de 2021 a 2025 para el techo | Pilares y planta, aplicados. Vidrios, luces y unión con la pared, aproximados |
| Hastial suroeste y tubos metálicos | 259, 903 | Mapillary 381199136455440 (24/11/2018) y 475206543738379 (12/05/2018) | Aplicado |
| Chimeneas de obra | 274, 904 y 276, 897 | Las mismas; LiDAR | Aplicado; remates aproximados |
| Fachadas trasera y nordeste | 277, 903 y 282, 891 | Sin foto útil | Lisas |
| Explanada | 250, 884 | Ortofoto de 2025; LiDAR | Contorno aplicado, recortado al oeste para no pisar el ramal. Material, aproximado |
| Terraza y parasoles rojos | 273, 883 | Ortofotos; parasoles, de la de 2021 | Aplicado; número de mesas, aproximado |
| Cuatro coches | 246, 888 | Ortofotos | Aplicado; modelos inventados |

No se sabe cómo es la fachada después de 2018. El autor envió una captura de Street View: no se ha tomado nada de ella.

## MAP-08 · 31/12/2026

Planta: ortofoto del ICGC. Cotas: su LiDAR 2021-2023. Ambos CC BY 4.0. Trazado del canal: OpenStreetMap. El aspecto sale de fotos del autor, solo miradas.

| Elemento | Posición (x, z) | Fuente | Resultado |
|---|---|---|---|
| Rasante del Pont Vell | -429, -1214 a -464, -1330 | LiDAR | Aplicada: de 146,9 a 156,1 y 155,1 m. Se descuenta cerca de un metro por los pretiles |
| Tres pilas y tajamares aguas arriba | z -1243, -1266 y -1300 | Ortofoto | Aplicado |
| Cuatro arcos de 8,8, 18, 28,4 y 24 m | — | Hueco entre pilas; fotos para la forma | Aplicado. Altura de las claves, aproximada |
| Estribo de la otra orilla | -464, -1331 | LiDAR | El relieve de 4 m tapaba el último arco: rebajado bajo el puente y subido detrás |
| Orillas del canal, dos tramos descubiertos | 71, -1085 a -419, -1209 y -430, -1207 a -455, -1193 | Ortofoto | Aplicado, con ±0,5 m |
| Cota del agua, 145,55 | — | El LiDAR no la mide | Aproximada: algo más de un metro bajo los muelles, como en las fotos |
| Pista contigua | orilla sur | Ortofoto | Es una senda estrecha. Se conserva apartada del muro, sin coches |
| Pasarela y bóveda de la carretera | -356, -1212 y -347, -1216 | Ortofoto; fotos | Aplicado; despiece aproximado |
| Rejas, macetas, tendederos, globos, plátanos encalados y cipreses | -420 a -357 | Fotos del autor | Aplicado; número y sitio exacto, aproximados |
| Compuertas de la toma y escaleras de salida | — | — | Añadido: las escaleras hacen falta para salir del agua |

## FAC-13 · 31/12/2026

| Elemento | Posición (x, z) | Fuente | Resultado |
|---|---|---|---|
| Explanada sin asfaltar, gris | 250, 884 | Foto del autor, solo mirada | Aplicado. Rodadas, inventadas |
| Siete coches ante el talud y tres al nordeste | 245, 888 y 257, 873 | La misma foto; ortofotos del ICGC | Número y lado, aplicados; modelos, inventados |
| Chopos tras los coches y junto a la casa | 245, 897 y 287, 884 | La misma foto | Aplicado; sitio exacto, aproximado |
