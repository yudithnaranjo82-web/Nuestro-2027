# Nuestro 2027

Álbum web estático para registrar y compartir los recuerdos de 2027. Usa HTML, CSS, JavaScript ES modules y Supabase. Está preparado para GitHub Pages (incluidos repositorios publicados bajo `/nombre-del-repo/`).

## Qué incluye

- `index.html`: portada, doce meses, galería reciente y acceso al Wrapped.
- `mes.html`: vista de un mes (`?month=1` a `?month=12`) o resumen anual (`?view=wrapped`).
- `admin.html`: acceso privado, formulario CRUD y filtro mensual.
- `css/`: estilos responsive del sitio público y panel.
- `js/`: configuración, cliente Supabase, utilidades de almacenamiento y lógica de las vistas.
- `supabase-schema.sql`: tablas, índices, trigger, políticas RLS y bucket.
- `assets/`: carpeta reservada para recursos estáticos propios (no es necesaria para arrancar).

## Arquitectura

El navegador descarga los archivos estáticos desde GitHub Pages. Los módulos JS se conectan directamente a Supabase usando la clave pública (anon/publishable). Supabase Auth mantiene la sesión del administrador; RLS decide en el servidor qué operaciones están autorizadas. La web pública consulta recuerdos de 2027 sin login. Las fotografías se guardan en el bucket `memory-photos`, público solo para lectura; las escrituras y borrados están protegidos por políticas de Storage.

**No existe un servidor propio.** La clave pública es visible por diseño; la seguridad depende de RLS y de no conceder acceso administrativo a otros usuarios. Nunca pongas una `service_role` key en el navegador ni en GitHub.

## Parte A — Configurar Supabase

1. Entra en [supabase.com](https://supabase.com/) y crea una cuenta. Pulsa **New project**, elige una organización, un nombre (por ejemplo `nuestro-2027`), una contraseña fuerte para la base de datos y una región. Guarda la contraseña en un gestor seguro.
2. Espera a que el proyecto esté listo. Ve a **Authentication → Users → Add user**. Crea tu usuario con tu correo y una contraseña robusta. Si aparece la opción de confirmar email, puedes marcarlo como confirmado para tu propia cuenta.
3. Copia el UUID del usuario que acabas de crear.
4. Ve a **SQL Editor → New query**, pega todo `supabase-schema.sql` y ejecútalo. El SQL crea la tabla `admin_users` vacía y el bucket.
5. En otra consulta SQL, autoriza tu cuenta sustituyendo el UUID:
   ```sql
   insert into public.admin_users (user_id)
   values ('TU-UUID-DE-AUTH-USERS');
   ```
   Haz esto solo desde el SQL Editor del proyecto. No añadas políticas que permitan al público insertar o modificar `admin_users`.
6. En **Project Settings → API** (o **Data API / API Keys**, según la interfaz actual), copia la **Project URL** y la clave pública **publishable** o la clave legacy **anon**. No copies `service_role` ni `secret`.
7. Abre `js/config.js` y reemplaza:
   ```js
   export const SUPABASE_URL = "https://TU-PROYECTO.supabase.co";
   export const SUPABASE_ANON_KEY = "TU_CLAVE_PUBLICA_ANON_O_PUBLISHABLE";
   ```
8. El bucket `memory-photos` se crea con el SQL. En **Storage**, comprueba que existe y que su visibilidad es pública para lectura. No cambies las políticas generadas por el SQL. El límite de archivo está configurado en 12 MB; el panel optimiza imágenes antes de subirlas.
9. En **Authentication → Providers → Email**, deja habilitado Email/Password. En **Authentication → Settings → User signups**, desactiva los registros públicos (Allow new users to sign up). La cuenta de administrador ya la creaste desde el panel de Supabase. La autenticación por contraseña sigue disponible para esa cuenta.
10. Verifica RLS: en **Table Editor → memories**, RLS debe estar activo. Las políticas permiten SELECT público; INSERT/UPDATE/DELETE requieren una sesión autenticada cuyo UUID figure en `admin_users`. `admin_users` no tiene políticas de escritura desde el navegador.

> Nota: el sitio público muestra todo el contenido de la tabla `memories` del año 2027. No guardes información que no quieras compartir con Lauren o con cualquier visitante que tenga la URL.

## Parte B — Publicar en GitHub Pages

1. Crea una cuenta en [github.com](https://github.com/) si todavía no tienes una.
2. Pulsa **New repository**. Ponle un nombre, por ejemplo `nuestro-2027`. Para una primera publicación puedes elegir **Public**. Crea el repositorio.
3. Entra al repositorio y pulsa **Add file → Upload files**. Descomprime este ZIP y arrastra el contenido de la carpeta `nuestro-2027` (los archivos `index.html`, `admin.html`, `css/`, `js/`, etc.) a la raíz del repositorio. También puedes usar Git desde tu ordenador.
4. Pulsa **Commit changes**.
5. Abre **Settings → Pages**. En **Build and deployment**, elige **Deploy from a branch**, rama `main`, carpeta `/(root)`, y guarda.
6. Espera a que GitHub publique. La URL habitual será `https://TU-USUARIO.github.io/nuestro-2027/`. Para un repositorio especial llamado `TU-USUARIO.github.io`, la URL será `https://TU-USUARIO.github.io/`.
7. Abre la URL desde un teléfono. Comprueba portada, meses y galería. Abre también `https://TU-USUARIO.github.io/nuestro-2027/admin.html` e inicia sesión. Si aparece un error de configuración, revisa `js/config.js`, la URL, la clave y el SQL.
8. Si utilizas un dominio personalizado, configúralo desde **Settings → Pages → Custom domain** y sigue la verificación DNS de GitHub.

Todas las rutas internas son relativas (`./css/...`, `./js/...`) y los enlaces incluyen `./`; por eso funcionan tanto en la raíz como en un subdirectorio de Pages.

## Parte C — Uso diario desde el móvil

1. Abre `.../admin.html` e inicia sesión con el correo y contraseña que creaste en Supabase.
2. En **Agregar un recuerdo**, elige una fecha de 2027 y un tipo:
   - **Recuerdo o anécdota**: historias y detalles.
   - **Día que nos vimos**: se usa para el contador de días juntos.
   - **Plan o actividad**: se usa para el contador de planes.
   - **Fotografía**: entrada de foto; también puedes adjuntar una foto a cualquier tipo.
3. Escribe un título. Añade descripción y lugar si quieres. Para una foto, selecciona un archivo JPG, PNG, WebP o AVIF. Se optimiza en el navegador y se sube a Storage.
4. Marca **Destacar este recuerdo** para incluirlo en la lista de destacados del Wrapped.
5. Pulsa **Guardar recuerdo**. Debe aparecer en la lista inferior y en la página pública.
6. Para editar, pulsa **Editar** en la entrada. Cambia los campos y guarda. Si eliges una nueva foto, la anterior se elimina después de guardar correctamente.
7. Para borrar, pulsa **Borrar** y confirma. Se elimina el registro y se intenta borrar la foto asociada. Si el borrado de la foto falla, el registro igualmente queda eliminado y puede ser necesario limpiar el archivo desde Storage.
8. Usa el filtro por mes para encontrar entradas.

Los cambios aparecen al recargar la página pública. La portada muestra una vista de los recuerdos por mes y hasta ocho fotos recientes. Cada mes tiene estadísticas. El Wrapped calcula datos con las entradas existentes; los días juntos se cuentan por fechas únicas, aunque se guarden varias entradas el mismo día.

## Parte D — Código QR

1. Cuando la página esté publicada definitivamente, copia la URL pública completa, por ejemplo `https://TU-USUARIO.github.io/nuestro-2027/`.
2. Genera un QR con un generador de confianza o con una herramienta local. Introduce la URL exacta, no la dirección de `admin.html`.
3. Descarga el QR en SVG o PNG de buena resolución e imprímelo o inclúyelo en una tarjeta.
4. Antes de compartirlo, escanéalo con un segundo teléfono que no tenga sesión de Supabase. Debe abrir la portada y permitir ver recuerdos y fotos sin iniciar sesión.
5. Conserva el mismo repositorio y la misma URL para que el QR siga apuntando al sitio. Si renombras el repositorio, cambias de usuario o eliminas el sitio, la URL puede cambiar o dejar de funcionar. Para mayor estabilidad, considera un dominio propio renovado a tu nombre.

## Parte E — Cambios y mantenimiento

Desde el panel puedes añadir, editar y borrar contenido, cambiar fechas, tipos, títulos, descripciones, lugares, fotos y la marca de destacado. No necesitas editar código para esas tareas.

Para cambiar colores, tipografía, espaciado o responsive, modifica `css/main.css` o `css/admin.css`. Para cambiar comportamiento, consulta `js/app.js`, `js/month.js` y `js/admin.js`. Mantén `js/storage.js` como capa común de acceso a Supabase. Si cambias columnas o políticas, actualiza `supabase-schema.sql` y aplica una migración equivalente en Supabase antes de desplegar el nuevo frontend.

Para publicar cambios de diseño o código, sube los archivos modificados al mismo repositorio y espera a que GitHub Pages termine el despliegue. Los recuerdos guardados en Supabase no se borran al actualizar los archivos estáticos. Haz copias de seguridad periódicas desde Supabase (Database backups/export y Storage) y mantén seguras las credenciales de acceso.

## Comprobaciones y límites conocidos

- No se incluye ninguna fotografía ni recuerdo inventado: el contenido empieza vacío.
- No se puede verificar la conexión real sin las credenciales de tu proyecto Supabase.
- La página usa el CDN de `@supabase/supabase-js` y Google Fonts; se necesita conexión a Internet.
- Las estadísticas se calculan en el navegador a partir de los datos consultados. El Wrapped está disponible desde el primer día y se actualiza conforme agregas entradas; no requiere una tarea programada el 31 de diciembre.
- El formulario limita las fechas a 2027. Las entradas y fotos son visibles para cualquiera que visite la web, porque esa es la finalidad del álbum.
- La URL de GitHub Pages y el QR duran mientras el repositorio/sitio y la dirección sigan activos.
