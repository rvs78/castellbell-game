# Añadir un vehículo

**Coche o furgoneta**
1. Medidas y forma en `FICHAS`, `src/vehicles/cars.ts`: copia la más parecida. Son cotas reales en metros.
2. Velocidad, aceleración, agarre, precio y sonido en `MODELS`, `src/vehicles/vehicle.ts`.
3. Revisa todas las vistas en `/tools/coches.html?ids=<id>&v=f`, y con `r`, `l` e `i` (puesto de conducción).

**Moto, bici o patinete**
1. Medidas en `DOS`, `src/vehicles/bikes.ts`: ruedas, ejes, manillar, sillín y estribos. Los puntos de apoyo colocan solos a quien conduce.
2. Modelo en `BIKES`, `vehicle.ts`: `cuesta` (cuánto frenan las subidas), `campo` (velocidad fuera del asfalto) y `energia`.
3. Añádelo a `RODADO` si debe circular por el pueblo.
4. `IDS=<id> npm run prueba -- dosruedas`: manos en los puños y pies en su sitio.

**En todos los casos**
- Nombre comercial sí, logotipo no. Matrícula genérica.
- `npm test` comprueba velocidad, marcha atrás, medidas y vértices.
- Máximo: 11.000 triángulos con detalle y 3.400 sin él en las motos y bicis.
