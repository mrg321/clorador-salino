# Cloración salina · anteproyecto para proveedores

Modelos de la arqueta existente (AS_IS2) y de las propuestas Zodiak (TO_BE7) y SaltTek (TO_BE9_SaltTek). Son representaciones para estudiar la reforma. Las dimensiones de la instalación y la compatibilidad de los equipos requieren comprobación en obra.

## Abrir el visor

En Windows con Python 3, hacer doble clic en `Abrir visor.cmd`. Se abre el navegador y se sirve únicamente la carpeta docs en la interfaz local. Cerrar la consola al terminar. Abrir el HTML directamente con file:// impide cargar los modelos en muchos navegadores.

El visor requiere WebGL 2. Usa la búsqueda para localizar componentes por nombre o referencia. Los rótulos se activan desde Capas o seleccionando uno en la lista. El botón Ayuda recoge los controles de ratón, teclado y gestos. En navegadores sin pantalla completa se ocultan los controles superiores para ampliar el área de trabajo.

Para cambiar el código del visor, editar `src/visor.js` y ejecutar `npm ci` y `npm run build`. El paquete generado, la tipografía, los iconos y Draco se sirven localmente. Las pruebas se ejecutan con `npm test` y requieren Google Chrome. Generan capturas privadas en documentacion.

## Catálogo técnico

Abre el icono del libro para buscar por marca, equipo o referencia y filtrar por instalación. Selecciona una pieza y pulsa **Ver en 3D**. Desde el visor, **Ficha técnica** vuelve a la familia de la selección.

Las 17 fichas agrupan 540 elementos físicos distintos entre los dos modelos. Los recuentos incluyen tornillos y otras partes individuales. No sirven como cantidades de compra. Las dimensiones XYZ corresponden a la caja envolvente de la pieza seleccionada en los ejes de la escena. Las referencias comerciales orientan el presupuesto y pueden diferir del equipo instalado.

Los textos y enlaces están en `docs/datos/catalogo.json`. La función `family` de `src/catalogo.js` agrupa las piezas. Tras editar cualquiera de ellos, ejecutar `npm run build` y `npm test`. Al cambiar los modelos, revisar las asignaciones si se renombran piezas o cambian las referencias.

## Capas y medidas

El panel **Capas** permite ocultar o atenuar sistemas. Las paredes son independientes del suelo y la repisa. Las preferencias se mantienen al pasar de un modelo a otro. Seleccionar una pieza desde la lista vuelve a mostrar su capa. Restaurar recupera la visibilidad inicial. Al activar los rótulos se prioriza la legibilidad y se omiten los que se solapan. Las flechas muestran el sentido del agua.

La regla mide la distancia recta entre puntos de las superficies del modelo. Las piezas atenuadas, los rótulos y las flechas se omiten al medir. Es posible girar o ampliar el modelo entre puntos. Las diferencias X, Y y Z son absolutas, en milímetros y con los ejes de Blender. La lectura no representa el recorrido de una tubería ni garantiza la holgura mínima entre dos piezas. Para medir de nuevo basta con marcar otro par de puntos. Se puede deshacer un punto o borrar todo.

Cambiar de modelo o salir del modo de medición elimina las medidas. Ocultar o atenuar una capa elimina las que dependen de ella. No se guarda información en un servidor.

## Comparar los modelos

La pestaña **Comparar** muestra el estado actual junto a la última propuesta seleccionada (Zodiak al iniciar). Los botones sobre la propuesta permiten cambiar entre Zodiak y SaltTek. Para abrir SaltTek directamente, añade `?vista=compare&propuesta=salttek` a la URL del visor. Cada propuesta tiene sus propios estados y recuentos. El visor usa una sola cámara y dos áreas de dibujo a la misma escala. En móvil vertical se apilan. Se puede girar, desplazar, ampliar, seleccionar y enfocar una misma pieza en ambas versiones. Las capas físicas se aplican a las dos. La regla, las flechas y los rótulos están disponibles en las vistas individuales.

Los botones de la leyenda filtran la escena y la lista. Para ver solo las diferencias, desactivar **Conservados**. La paleta alterna entre colores de estado y originales. El azul identifica la selección. Los recuentos por estado son independientes de las capas ocultas.

| Color | Estado | Criterio |
| --- | --- | --- |
| Gris | Conservado | Mismo identificador y referencia, sin diferencia geométrica significativa |
| Verde | Nuevo | Solo aparece en la propuesta |
| Naranja | Modificado | Misma identidad con cambio de referencia, geometría o posición |
| Rojo | Retirado | Solo aparece en el estado actual |

El cable entre el cuadro y la caja de bornes de la bomba figura como conservado por previsión de reutilización. Su trazado se adapta al bypass. El comparador mantiene ambas geometrías y explica el desvío en la ficha. La excepción solo se aplica mientras coincidan las firmas de los dos equipos de conexión y la referencia del cable. Confirmar la longitud útil en obra.

Cuando cambia la firma de un objeto físico, Blender calcula la mayor distancia observada desde los vértices de una malla hasta la superficie de la otra, en ambos sentidos. El umbral de 0,5 mm evita marcar pequeñas diferencias de representación. Los materiales visuales por sí solos no determinan un cambio de instalación. El script comprueba las huellas SHA-256 de los tres GLB antes de reutilizar la comparación.

## Regenerar en Windows

Se ha probado con Blender 5.3, Node.js 26 y PowerShell 7. Las fuentes privadas se colocan en `blender/AS_IS2.blend`, `blender/TO_BE7_muse.blend` y `blender/TO_BE9_SaltTek.blend`. Si no existe `TO_BE7_muse.blend`, la regeneración sigue admitiendo `TO_BE7.blend` como fuente Zodiak anterior. Para actualizar el proyecto, sustituir esas copias por las versiones guardadas que se quieran comparar.

```powershell
npm ci --ignore-scripts
./scripts/generar.ps1
```

El parámetro opcional `-Blender` admite otra ruta al ejecutable. El proceso abre sesiones independientes sin guardar los .blend, evalúa modificadores, convierte textos y curvas a mallas y exporta las piezas visibles. Las copias conservan la organización original. La clasificación web se hace en memoria.

## Integración del visor

- `docs/modelos/as-is.glb`, `docs/modelos/to-be.glb` y `docs/modelos/salttek.glb` comparten origen y escala. En Three.js se cargan con GLTFLoader y DRACOLoader. Usar la ruta relativa `./lib/draco/` para el decodificador.
- Cada nodo lleva `extras.id` y `extras.sistema`. El identificador se deriva del nombre de Blender. Mantener nombres estables para comparar versiones.
- `docs/datos/componentes.json` contiene las piezas, sus límites XYZ de Blender en milímetros y su estado por propuesta en `comparaciones` (`to-be` y `salttek`). Para pasar a glTF usar (x, z, −y) dividido por 1000.
- Un cambio de nombre puede aparecer como baja y alta. El catálogo completo incluye las anotaciones, pero el comparador excluye flechas y rótulos. Los tornillos y subpiezas se cuentan por separado. Estas cifras no son cantidades de compra.
- Los materiales web reproducen colores y opacidades de visualización con sombreado PBR simplificado. La apariencia depende de la iluminación del visor.

## Control de calidad

La reimportación comprueba los identificadores y las seis coordenadas extremas de cada pieza frente al original, con umbral de 0,5 mm. El validador de glTF revisa la estructura. La geometría Draco se comprueba por separado en Blender. Los registros quedan en `documentacion/`. El error de conversión no mide la precisión del levantamiento real.

## Publicación y privacidad

Solo se prevé servir `docs/`. La publicación en GitHub Pages queda pendiente. Los modelos GLB son descargables al publicarse. Revisar cualquier archivo público antes de compartir. Git excluye las fuentes Blender, documentación de trabajo y dependencias instaladas. Three.js y Draco incluyen sus licencias en `docs/lib/`.

## Solicitud de presupuesto

La página `docs/presupuesto.html` se puede enlazar directamente desde el correo o el dosier. Permite imprimir el alcance sin cargar WebGL y enlaza a `index.html?vista=compare` e `index.html?vista=catalogo`. No recoge datos ni envía mensajes. Revisar el texto si cambian los equipos previstos.

## Dosier y correo para proveedores

Ejecutar `node scripts/dosier.mjs` desde la raíz con Chrome y las dependencias del visor instaladas. Se generan dos vistas nuevas y se escriben el PDF y el correo en `documentacion/presupuesto/`, fuera del sitio público. Las plantillas son `scripts/dosier.html` y `scripts/correo.txt`.

Una vez publicada y comprobada la web, pasar como primer argumento su URL HTTPS con barra final para incorporar enlaces a los documentos. Sin argumento se genera la versión independiente. Revisar ambos archivos antes de enviarlos.
