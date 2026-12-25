# Mis exámenes de enero

Web de estudio guiado para seis exámenes de primero de Física. Al abrirla sale la lección del día, después los ejercicios con solución, y el plan se recalcula según lo que avanzas y los días que quedan.

## Publicarla con GitHub Pages

1. Crea un repositorio y sube **el contenido** de esta carpeta, con `index.html` en la raíz.
2. En el repositorio, entra en **Settings → Pages**.
3. En **Source** elige **Deploy from a branch**, rama `main`, carpeta `/ (root)`, y guarda.
4. En unos minutos GitHub te muestra ahí mismo la dirección de la web.

## Guardar el progreso de Lola y Hugo en GitHub

Al entrar se elige **Lola** o **Hugo**. Sin configurar nada, cada progreso se queda en ese navegador. Para que se guarde en GitHub:

1. **Crea un repositorio aparte para los datos**, llamado `estudio-datos`, y márcalo como **Private**. Ahí se crearán solos `lola.json` y `hugo.json`.
2. **Crea la clave de acceso** desde la cuenta dueña de ese repositorio: foto de perfil → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
   - **Expiration**: una fecha posterior al 22 de enero.
   - **Repository access**: **Only select repositories** → `estudio-datos`.
   - **Permissions**: **Contents** → **Read and write**. Nada más.
3. Abre la web, elige tu nombre, pulsa **Solo en este navegador** (arriba a la derecha) y pega la clave. Se hace una vez en cada dispositivo.

Cada cambio se guarda a los pocos segundos y queda como un *commit* con fecha y descripción. Para ver el historial, pulsa el estado de guardado y **Ver el registro**.

**Cuida la clave**

- No la escribas nunca en estos archivos ni la subas a un repositorio. Se escribe solo en la página y se queda en ese navegador.
- Las claves de este tipo solo funcionan con repositorios de la propia cuenta. Si Lola y Hugo usan cuentas distintas, la dueña o el dueño del repositorio crea dos claves, una para cada uno, y le pasa la suya en privado.
- Quien tenga una clave puede leer y cambiar los datos de los dos. Si se pierde un dispositivo, bórrala en esa misma pantalla de GitHub.

## Contraseñas de Lola y Hugo

Cada perfil pide su contraseña al entrar. En `nube.js` solo está su huella, no el texto.

Para cambiar una: abre la web, abre la consola del navegador (F12), escribe `await Nube.huella('la nueva')` y copia el resultado en `HUELLAS`, en `nube.js`.

Es un cierre para no entrar en el plan del otro, no una protección fuerte: la web se ejecuta entera en el navegador, y quien sepa programar puede saltárselo o adivinar una contraseña sencilla. No uses una contraseña que tengas en otro sitio. Lo que protege los datos en GitHub es que `estudio-datos` sea privado.

## Usarla en tu ordenador

Necesita un servidor local; con doble clic en `index.html` no carga las lecciones.

```bash
python3 -m http.server 8000
```

Después abre <http://localhost:8000>.

## Apuntes originales

Los PDF y cuadernos de los profesores no están en el repositorio porque no son míos para publicarlos. Si tienes las carpetas `pdf/` y `nb/`, ponlas junto a `index.html` y aparecerá el visor de apuntes en cada lección. `.gitignore` evita que `git` las suba, pero **no protege si arrastras los archivos a la web de GitHub**.

## Qué hay en cada archivo

| Archivo | Contenido |
| --- | --- |
| `c/*.md` | Lecciones y ejercicios de cada asignatura |
| `plan.js` | Fechas de examen, días sin estudio y reparto del plan |
| `parse.js` | Lectura del formato de las lecciones |
| `widgets.js` | Animaciones interactivas |
| `docs.js` | Lista de apuntes |
| `nube.js` | Perfiles y guardado en GitHub |
| `app.js`, `style.css`, `index.html` | La página |

## Límites

- En GitHub se guardan los temas estudiados, las notas, los tiempos, la importancia y el horario. Las preguntas y los borradores de respuestas se quedan en cada navegador.
- Las fórmulas y tipografías se cargan de internet.
- El panel de preguntas prepara el mensaje con la lección abierta para pegarlo en ChatGPT (se abre en una ventana pequeña) o en Claude, con tu cuenta de siempre. No responde dentro de la página ni gasta dinero.
