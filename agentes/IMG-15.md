# Revisión gráfica de la conducción

Revisión inicial sobre `8033759`, medidas sobre `36b3f14` y actualización a `cf70b59`. Para contar doce apartados se separan el desenfoque y el tratamiento del color. La expresión «Shafe drift» se interpreta aquí como un derrape controlado en curva.

| N.º | Técnica | Aplicación y límites |
|---|---|---|
| 1 | Fotogrametría | La geometría del municipio procede del Catastro y del LiDAR del ICGC. No hay una reconstrucción fotogramétrica 3D del pueblo. El asfalto y la roca usan [materiales](https://polyhaven.com/a/asphalt_04) [CC0](https://polyhaven.com/a/rock_face_03) de Poly Haven empaquetados con `tools/textures/bake.py`. Las fotos del autor siguen fuera del juego. |
| 2 | Modelos de alta densidad | `Vehicle.detalle` y `cochesCerca` reservan el modelo con interior para distancias cortas. Los coches de calle se prueban con menos de 17.000 triángulos de carrocería cerca y 4.000 lejos. |
| 3 | Ruido de crestas | `bocanadas` combina cinco octavas con crestas para la densidad del humo. Se genera una lámina al inicio y se reutiliza. |
| 4 | Iluminación HDR | `Sky` calcula el entorno con PMREM a partir del cielo dinámico. No usa una panorámica HDRI fotográfica fija. |
| 5 | Mapas de sombras | Sol con PCF en media y alta, a 1024 y 2048 respectivamente. Se conserva el ajuste a la cuadrícula del mapa de sombras. |
| 6 | Desgaste | Los materiales de `surface.ts` y `town.ts` modulan suciedad, desgaste y rugosidad de muros y calzadas. No se aplica una máscara de curvatura a cada objeto. |
| 7 | Humo con volumen aparente | Para las ruedas se aproxima la absorción por el espesor de una esfera en cada partícula orientada a la cámara. No se simula un fluido 3D. |
| 8 | Marcas de derrape | En media y alta se proyectan dos bandas sobre los triángulos de asfalto. Una malla de hasta 192 tramos que desaparecen a los 8 s. |
| 9 | Partículas instanciadas | Las ruedas comparten el lote de `Particulas` con los demás efectos. En baja no emiten humo ni se calculan las huellas. |
| 10 | Desenfoque de movimiento | Solo al conducir en alta, con opción para desactivarlo. Al volver de otra calidad se descarta la matriz de la vista anterior. |
| 11 | Corrección de color | AgX en las tres calidades y ajuste de temperatura, saturación y viñeta en el pase final de media y alta. En alta se omite el pase de haces de luz si el sol no contribuye. |
| 12 | Derrape | Con freno y dirección a más de 9 m/s, el coche puede desviar su trayectoria hasta 0,15 radianes del morro. Recupera el agarre de forma progresiva. No se aplica a vehículos de dos ruedas. |

## Cómo comprobarlo

- `npm run prueba -- derrape` repite una misma frenada en las tres calidades. Comprueba los tramos, las emisiones, el ángulo final y la desaparición de los efectos. Aísla el coche del tráfico para poder comparar las imágenes.
- `npm run prueba -- rendimiento` compara medianas de siete muestras en calidad media. Los vehículos y las personas cambian entre ejecuciones.
- `npm test -- tests/vehicles.test.ts` comprueba además la distancia recorrida por las ruedas, la entrada y salida de la curva y los casos sin deriva.
- Las pruebas de navegador usan dibujo por software. Queda pendiente medir en un móvil físico en `REN-03`.

## Resultados en calidad media

Primera comparación entre `8033759` y la revisión basada en `36b3f14`.

| Lugar | Antes, llamadas y triángulos | Después, llamadas y triángulos | Máximo de triángulos después |
|---|---:|---:|---:|
| La Cova | 179 y 483.000 | 177 y 457.000 | 457.000 |
| Plaça de Barcelona | 217 y 510.000 | 183 y 472.000 | 544.000 |
| Avinguda | 189 y 464.000 | 179 y 437.000 | 450.000 |

Las tres medianas cumplen el presupuesto de 220 llamadas y 500.000 triángulos. La plaza todavía tiene picos. Las muestras no son idénticas por el tráfico y la actualización de la base. El desglose de vallas permite aislar un ahorro de unos 27.000 triángulos al omitir boyas, luces y carteles lejanos en los tres puntos. Las barreras físicas se conservan.

En la prueba de las ruedas, el giro anterior equivalía a 4,76 m cuando el coche avanzaba 2,48 m. Con la duración real de cada subpaso ambos recorridos coinciden. La prueba incluye recolocar el coche sin que pase el tiempo.

En la comprobación final con `cf70b59`, La Cova dio 176 llamadas y 459.000 triángulos, la plaza 179 y 461.000 y l’Avinguda 182 y 435.000. El pico de la plaza fue de 543.000. La Cova en alta quedó en 219 llamadas y 709.000 triángulos.

## Conducción y comprobaciones visuales

La prueba de pedales medía tiempo de reloj aunque el juego limita cuánto avanza en un fotograma lento. El coche podía seguir parado y el criterio anterior admitía 0 km/h. Con los mismos botones, pasos de 20 ms y espacio en el carril, el freno en D durante 1,6 s lo llevaba a −17,6 km/h. Tras 0,4 s en reposo la maniobra ahora usa una velocidad de referencia de 1,2 m/s. La palanca en R y el teclado conservan su respuesta. Se exige de −5 a −1 km/h en la prueba de juego.

Las pruebas de memoria y del azud antes imprimían valores falsos sin fallar. Ahora esperan a que se dibujen las figuras y aparezca la bruma, y fallan ante resultados incorrectos. La prueba de mobiliario actualiza el barrio al cambiar de posición.

Sobre `cf70b59` pasan los tipos, 186 pruebas unitarias y la compilación. La prueba de conducción dio −4,3 km/h en D y −20,1 km/h acelerando en R. Se verificaron también S, W, el guardado y la compra del coche. Vite sigue avisando del tamaño del paquete principal (1,61 MB antes de comprimir).

[Plaza antes](IMG-15/antes.png) · [Plaza después](IMG-15/despues.png) · [Derrape en alta](IMG-15/derrape.png)
