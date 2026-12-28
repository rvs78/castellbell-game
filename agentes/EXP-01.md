# EXP-01 · Memoria de integración · 28/12/2026

Base `ba1f687211cfcd5a8a207f3cdfa565a4e50352c8`, rama `tarea/EXP-01`. El juego es una web estática de exploración móvil. Se conservan perímetro, coordenadas, índices, recursos binarios, personajes ficticios y guardado v1. El objetivo general sigue reservado a OBJ-01.

## Plan y contratos

1. Revisar materiales, fotos y habilidades. Cinco guías locales, sin instalar ejecutables ni complementos de red.
2. Mantener el mapa. Sobre las fachadas existentes del Casino (83, 80, 82) se añaden vierteaguas, remates y molduras. En surface.ts se reutiliza el canal de color de la capa 16 para veladuras en revoco y granito verticales, solo con detalle activo y atenuación entre 12 y 42 m. No hay fotos incrustadas ni nuevas descargas.
3. En nature.ts se ajusta la luz hemisférica, se evita reconstruir sectores de bosque ya completos y se usa geometría lejana en sectores adyacentes de calidad media. En game.ts, selección lineal de dos farolas y sesgo de sombra por calidad. Medir llamadas y triángulos con la misma cámara. No extrapolar FPS del emulador.
4. En creator.ts hay tres ángulos y restauración del aspecto inicial. people.ts espera ambos esqueletos antes de montar personajes. El integrador de vehículos limita el subpaso a 1/60 s y conserva el límite espacial de 55 cm. El freno sujeta en pendiente. La inversión por pedal prolongado sigue en game.ts.
5. State conserva la deuda y el enfriamiento de 28 s por estrella sin vigilancia. El máximo sube a cinco. La velocidad de persecución depende del nivel y se mantienen dos patrullas en baja y tres en las demás. El pago automático y el Ajuntament usan las mismas reglas.
6. La ruta vive en Save.ruta, opcional e inicializada bajo demanda. No ocupa el campo mission. Acceso por Pausa. Se detiene en interiores, menús, acciones ocupadas y encargos. El marcador de la ruta tiene prioridad sobre el destino manual mientras está activa. Acercarse andando a menos de cinco metros. Casino, Ajuntament y Jackpot otorgan 8, 12 y 20 € una vez. Forn, farmacia y Cal Mau contienen venda, botiquín y vida extra, también fuera de la ruta. Los objetos son entradas de bag.
7. La herida es una penalización ficticia por agotar el tiempo. A cero salud se pierde una vida y se reaparece en el mismo sitio. A cero vidas se desactiva el reto. Al reintentar se mantienen premios y secretos. Choques y caídas sin daño personal.

## Atlas de consulta

No subir fotografías, copiar texturas, transcribir matrículas ni usar Google Maps. Los tonos son aproximaciones artísticas. Confirmar índices, dirección y fotos del autor antes de construir otra fachada.

| Referencia | Lectura visual y aplicación |
|---|---|
| [Casino, obras municipales](https://www.castellbellielvilar.cat/actualitat/noticies/comencem-les-obres-de-rehabilitacio-de-la-facana-del-casino-borras.html) | Huecos en arco, zócalo y líneas horizontales. Evitar tomar como color definitivo la malla de obra. Remates en el modelo existente. |
| [Sala del Casino](https://naciodigital.cat/manresa/politica/castellbell-i-el-vilar-renova-la-coberta-de-la-sala-petita-del-casino-borras.html) | Cerchas y cubierta cálida para una futura escena interior. |
| [Oficinas](https://patrimonicultural.diba.cat/element/oficines-de-la-fabrica-borras-el-borras-2) | Ladrillo rojizo, zócalo mineral, cuerpo blanco, franjas de ventanas y escalera. Candidato a brick, concrete y plaster. |
| [Fábrica](https://patrimonicultural.diba.cat/element/edifici-principal-colonia-borras) | Frontón, ritmo vertical de huecos y recercados de ladrillo. Contrastar estado actual antes de modelar. |
| [Viviendas](https://patrimonicultural.diba.cat/index.php/print/pdf/node/45728) y [conjunto](https://patrimonicultural.diba.cat/index.php/print/pdf/node/45289) | Separar los bloques residenciales de las naves. Verificar pasos y portales en Joaquim Borràs. |
| [Masoveria](https://patrimonicultural.diba.cat/element/masoveria-del-borras) | Contrastar cubiertas y proporciones con la ortofoto ICGC. |
| [Pont Vell](https://naturalocal.net/es/actividades/barcelona/pont-de-castellbell-i-voltants) y [Burés](https://www.minube.com/rincon/colonia-bures-a2209244) | Arcos de piedra, teja, vegetación de ribera y silueta de Montserrat. Distinguir Burés de Borràs. |
| [Ajuntament](https://www.regio7.cat/successos/2025/03/16/adria-valls-alcalde-castellbell-devastacio-115361795.html) | Piedra irregular, balcón corrido y jambas claras. Fachada 88 ya personalizada. Verificar los huecos con foto frontal actual del autor. |
| [Sagrada Família de la Bauma](https://patrimonicultural.diba.cat/element/sagrada-familia-de-la-bauma) y [fábrica](https://patrimonicultural.diba.cat/element/fabrica-de-la-bauma) | Rosetón, torre circular y contrafuertes frente a las naves lineales junto al agua. Priorizar silueta y geometría distante antes del detalle. |

## Selección de guías

Origen [CloudAI-X](https://github.com/CloudAI-X/threejs-skills/tree/9dd1234d3a3bbc23be6d0d46bce63c2962b940c6), copia de los cinco SKILL.md y licencia MIT en agentes/skills. Lectura manual desde AGENTS.md. Revisar las diferencias antes de actualizar. El contenido técnico incluye ejemplos de código y es de terceros. No otorga permisos. Se descartó la guía de física centrada en Rapier porque aquí ya hay un integrador propio. [Margin Systems](https://github.com/marginsystems/threejs-game-rendering) ofrece ejemplos de juego, pero no se necesita su instalador. [SoftwareInFocus](https://github.com/SoftwareInFocus/threejs-skills) cubre más procesos de desarrollo, que duplicarían el tablero y los flujos locales. No se certifica la seguridad de repositorios completos.

## Verificación y relevo

Ejecutar npm ci, npm run tareas -- --validar, npm run check, npm test, npm run build y npm run prueba -- ruta portada conduccion policia edificios rendimiento. Para edificios usar servidor de desarrollo. Comprobar ambos formatos y el estado de una partida v1 previa. Revisar las capturas del Casino de día y noche, cambios de sector del bosque y texto de Pausa en pantallas pequeñas. La prueba ruta teletransporta entre paradas, así que falta comprobar el itinerario continuo a pie. Primera verificación en el commit 95a05c7. GitHub Actions aprobó la revisión con el lockfile original. En local pasaron 35 pruebas y la ruta vertical en Chromium. La muestra junto a La Cova en baja, media y alta fue respectivamente 114/376, 178/587 y 242/735 (llamadas/miles de triángulos). Es una muestra sin semilla fija, no demuestra una subida de FPS. En media queda por reducir el coste de las sombras (38 llamadas y 170 mil triángulos en esa muestra). Con el servidor de desarrollo también se comprobó la selección horizontal, el índice de edificios del Casino y la multa de 50 €. Las capturas lentas en software necesitaron 30 s de margen en vez de 6 s. Revisar la solicitud de cambios para el estado final.

## Publicación y comprobaciones del 28/12/2026

La [PR #1](https://github.com/rvs78/castellbell-game/pull/1) integró `fb1966b` en `main` mediante `6f59da3`. [GitHub Pages publicó la versión](https://github.com/rvs78/castellbell-game/actions/runs/52323578836). En la web pública se pudo elegir personaje, salir a la calle y ver «Ruta del Borràs» en Pausa. La ejecución automatizada de portada y conducción contra la web se interrumpió al conectar (`ERR_CONNECTION_RESET`), antes de cargar el juego.

| Tarea | Evidencia para continuar |
|---|---|
| CON-01 | En desarrollo, D con freno durante 1600 ms dio 0 km/h tras la secuencia de marchas. En llano a 60 pasos/s, la simulación aislada invirtió a los 0,4 s y alcanzó −17,43 km/h a los 1,6 s. Ninguno de estos datos valida el intervalo del ensayo. El guion usa el ratón sobre los controles y espera tiempo real. Comparar con el avance del simulador y probar el gesto en móvil cuando sea posible. |
| EXP-02 | El guion de ruta sí completó las tres etapas con teletransporte. Queda validar los caminos, el tiempo y la continuidad del guardado anterior. |
| REN-01 | En calidad media se midieron 178 llamadas y 587 mil triángulos. Repetir con cámara y semilla iguales antes y después. El presupuesto exige menos de 220 llamadas y 500 mil triángulos. Las mediciones en móvil real corresponden a REN-03. |

Consulta [el tablero](tareas.json) para el estado actual y [coordinación](coordinacion.md) para reservar. Las fachadas siguen pendientes de referencias del autor.
