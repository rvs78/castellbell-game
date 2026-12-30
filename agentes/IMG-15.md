# Revisión gráfica de la conducción

Base `8033759`. Para contar doce apartados se separan el desenfoque y el tratamiento del color. La expresión «Shafe drift» se interpreta aquí como un derrape controlado en curva.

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
