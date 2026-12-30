# Recomendaciones

## Orden sugerido

1. **Errores que indique el autor**, antes que cualquier mejora.
2. **`FAC-06` y `FAC-02`**, una calle por agente. Tras cada fachada, pasa `rendimiento`: en media queda poco margen.
3. **`REN-03`** en cuanto el autor diga cómo va en su móvil: puede cambiar todas las prioridades de imagen.
4. **Refinar sombras y volumen cercano**, con la tabla de [`ESTADO.md`](ESTADO.md).

## Trampas conocidas

- **No abras más de dos navegadores de prueba a la vez.** Con cuatro, la carga pasa de 8 a 13 s y fallan todos sin que haya ningún error. El lanzador ya lo limita.
- **Los fotogramas por segundo de las pruebas no valen:** el dibujo se hace por software. Compara llamadas y triángulos.
- **Las pruebas con azar engañan.** Antes de dar por rota una función, compárala con `main` en las mismas condiciones y con semilla fija, como hace `persecuciones`.
- **Los dientes del vestuario en primera persona:** al acercar la cámara al cuerpo se ve la ropa por dentro. Se evita con el plano cercano (`cam.near`) y ocultando la cabeza.
- **Lámina de rótulos llena:** `Rotulos` lanza un error al pasar de 2048 píxeles de alto. Agranda la lámina o reduce los rótulos.
- **Dos superficies en el mismo plano parpadean.** Sepáralas al menos 1 cm o usa `polygonOffset`.
- **Vehículos aparcados en curvas** atascan el tráfico. Tras cambiar aparcamientos, pasa `rutinas`.
- **Un cambio en `src/places/places.json`** puede dejar una puerta inaccesible: `npm test` lo detecta.
- **`public/people` pesa 12 MB** y se descarga mientras se juega; la carga inicial debe seguir por debajo de 15 MB.

## Medidas de referencia

A las 12 h, prueba `rendimiento`, tras `REN-01`, salvo la plaza, medida seis veces tras `REN-02`. En calidad media, mediana de siete muestras; tres ejecuciones. Los valores anteriores son de una sola muestra.

| Lugar | Calidad | Antes | Ahora | Presupuesto |
|---|---|---|---|---|
| La Cova | Baja | 134–139 y 408.000 | 106–108 y 273.000–277.000 | sin definir |
| La Cova | Media | 189–196 y 562.000 | 164–169 y 397.000–414.000 | 220 y 500.000 |
| La Cova | Alta | 251–258 y 688.000 | 210 y 662.000 | 350 y 1.000.000 |
| Avinguda | Media | 272 y 610.000–621.000 | 187–206 y 428.000–447.000 | 220 y 500.000 |
| Plaça de Barcelona | Media | 324–328 y 696.000–710.000 | 186–217 y 426.000–456.000 con atasco | 220 y 500.000 |

**29/12/2026**, tras el relieve, las fachadas de Borràs y los efectos gráficos (mediana):

| Lugar | Calidad | Llamadas y triángulos |
|---|---|---|
| La Cova | Media | 170 y 456.000 |
| La Cova | Alta | 225 y 784.000 |
| Avinguda | Media | 202 y 473.000 |
| Plaça de Barcelona | Media | 203 y 490.000 |

Tras [IMG-15](IMG-15.md), las medianas en media son 177 llamadas y 457.000 triángulos en La Cova, 183 y 472.000 en la plaza y 179 y 437.000 en l’Avinguda. En la plaza una muestra llegó a 544.000.

### Móviles reales

Pendiente (`REN-03`).

| Modelo | Calidad | Fotogramas junto a La Cova | Fecha |
|---|---|---|---|

## Mejoras que valdría la pena estudiar

- Partir el paquete de JavaScript (1 MB sin comprimir, unos 320 kB comprimido): minijuegos, creador e interiores se pueden cargar cuando hagan falta.
- Funcionamiento sin conexión con un *service worker*.
- Proteger `main` en GitHub para exigir solicitud de cambios y la comprobación `revisar`. Lo tiene que activar el autor en *Settings → Branches*.
