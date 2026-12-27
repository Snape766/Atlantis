# ATLANTIS NETWORK — Premium Edition

Plataforma web de Atlantis Network para Minecraft, con identidad oceánica, páginas de modalidades, guías oficiales, foro de comunidad, autenticación y centro de administración.

## Incluye

- Portada premium con fondo oceánico animado mediante CSS, efectos sutiles y diseño responsive.
- Navegación adaptada a móvil y escritorio.
- Direcciones Java y Bedrock con botón para copiar.
- Fichas individuales para modalidades.
- Centro de guías: lectura pública y publicación limitada a Dueño/Admin.
- Foro general: lectura pública, creación de temas para usuarios autenticados y conversación con respuestas.
- Registro e inicio de sesión en `/cuenta` con Supabase Auth.
- Panel `/admin`: resumen, gestión de miembros/rangos, personalización visual y moderación del foro.
- Identidad personalizable desde el panel: nombre, eslogan, colores, logo principal, favicon, logo del foro, logo administrativo, fondo, IP, puerto y enlaces.
- Roles: Dueño, Admin, Mod, Staff, Usuario y VIP.
- Seguridad en base de datos mediante Row Level Security y funciones RPC para acciones sensibles.
- Animaciones ligeras que respetan `prefers-reduced-motion`.

## Tecnología

- Next.js 15 + React 19 + TypeScript
- Supabase: PostgreSQL, Auth, Row Level Security y Storage
- CSS propio y Lucide icons
- Despliegue recomendado: Vercel

## 1. Requisitos

Instala Node.js 20.11 o superior. Crea un proyecto en [Supabase](https://supabase.com) y una cuenta en [Vercel](https://vercel.com).

## 2. Instalar en Windows

1. Descomprime el ZIP.
2. Abre en VS Code la carpeta `atlantis-network-premium` (la carpeta que contiene `package.json`). No ejecutes npm en una carpeta exterior.
3. Copia `.env.example` y llama al archivo nuevo `.env.local`.
4. Instala e inicia el proyecto:

```powershell
npm install
npm run dev
```

Abre `http://localhost:3000`. Mantén la terminal abierta mientras trabajas. Para detener el servidor usa `Ctrl + C`.

## 3. Conectar Supabase

1. Crea un proyecto en Supabase.
2. Abre **SQL Editor** y ejecuta, en este orden:
   - `supabase/schema.sql`
   - `supabase/guides-migration.sql`
   - `supabase/branding-migration.sql`
   - `supabase/premium-hardening.sql`
3. Ve a **Project Settings → API** y copia Project URL y anon/public key.
4. Pega los valores en `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=TU_ANON_PUBLIC_KEY
```

5. Reinicia el servidor con `npm run dev`.
6. En **Authentication → Providers**, activa Email. Si deseas confirmar el correo, configura el proveedor de correo y conserva activa la confirmación.

No uses la clave `service_role` en el navegador ni en variables `NEXT_PUBLIC_`.

### Si la base de datos ya estaba instalada

No vuelvas a ejecutar `schema.sql` completo sobre una base de datos que ya tiene sus tablas y políticas. Ejecuta solo las migraciones que todavía no hayas aplicado. La migración `premium-hardening.sql` debe ejecutarse después de las tres anteriores.

## 4. Crear la cuenta Dueño

1. Abre `http://localhost:3000/cuenta`.
2. Crea tu cuenta con correo, contraseña y nombre de usuario.
3. Si la confirmación de correo está activa, confirma el mensaje recibido.
4. En Supabase → SQL Editor ejecuta una sola vez, cambiando el correo por el que registraste:

```sql
update public.profiles p
set role = 'Dueño'
from auth.users u
where p.id = u.id
  and u.email = 'TU_CORREO_DE_REGISTRO';
```

El trigger de registro establece `Usuario` por defecto. Nunca se permite escoger el rango desde el formulario público.

## 5. Rutas principales

| Ruta | Contenido | Acceso |
|---|---|---|
| `/` | Página principal | Público |
| `/modalidades/survival` | Ficha Survival | Público |
| `/modalidades/creativo` | Ficha Creativo | Público |
| `/guias` | Guías oficiales | Público |
| `/guias/nueva` | Publicar guía | Dueño/Admin |
| `/foro` | Foro general | Lectura pública |
| `/foro/nuevo` | Crear publicación | Cuenta autenticada |
| `/foro/[id]` | Tema y respuestas | Lectura pública; responder requiere cuenta |
| `/cuenta` | Registro e inicio de sesión | Público |
| `/admin` | Centro de administración | Dueño/Admin; Moderación también para Mod |

## 6. Roles y permisos

- **Dueño:** control de la plataforma y todos los módulos administrativos.
- **Admin:** gestión de miembros permitida por las reglas de seguridad, identidad visual y contenido oficial.
- **Mod:** herramientas de moderación del foro (ocultar, restaurar o eliminar publicaciones).
- **Staff:** rango de equipo reservado para herramientas de soporte que se incorporarán en el módulo de tickets.
- **Usuario:** publicar temas y responder cuando inicia sesión.
- **VIP:** distintivo/beneficios de comunidad; no concede permisos administrativos.

La interfaz no es la autoridad de seguridad. Las restricciones de rangos, publicaciones, guías y Storage se aplican también en PostgreSQL con RLS y funciones protegidas.

## 7. Personalizar el sitio

Entra a `/admin` con una cuenta Dueño/Admin y abre **Identidad visual**. Desde allí puedes actualizar nombre, eslogan, colores, IP Java/Bedrock, puerto, Discord, tienda y subir:

- Logo principal
- Favicon (ICO, PNG, JPG o WEBP)
- Logo del foro
- Logo del panel
- Fondo principal

Los archivos se almacenan en el bucket `site-assets`. La migración de branding crea el bucket y limita subidas, reemplazos y eliminaciones a Dueño/Admin. Los archivos deben pesar como máximo 3 MB. Evita subir SVG u otros formatos activos.

El fondo ambiental está construido con CSS, no con vídeo ni canvas permanente. En dispositivos con `prefers-reduced-motion`, los efectos se detienen o reducen.

## 8. Moderación

Las cuentas Mod, Admin y Dueño pueden abrir el módulo **Moderación** de `/admin`. Desde allí pueden ocultar, restaurar o eliminar temas del foro. Ocultar es reversible; eliminar es permanente.

Los permisos de PostgreSQL impiden que el autor de un tema se otorgue permisos de moderación editando `is_hidden`. El cambio de rangos se hace mediante `set_member_role()` y queda registrado en `staff_audit_log`.

## 9. Publicar en internet con Vercel

1. Crea un repositorio privado en GitHub.
2. Sube el contenido de esta carpeta. No subas `.env.local`, `node_modules` ni `.next` (ya están excluidos por `.gitignore`).
3. Entra en [Vercel](https://vercel.com), inicia sesión con GitHub y elige **Add New → Project**.
4. Importa el repositorio. Vercel detecta Next.js automáticamente.
5. En **Environment Variables**, añade `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` con los valores del proyecto Supabase.
6. Pulsa **Deploy**.
7. En Supabase → Authentication → URL Configuration, establece la URL publicada como **Site URL** y añade las URLs de retorno de tu dominio en **Redirect URLs**.
8. Para un dominio propio, añádelo en Vercel → Project → Settings → Domains y configura los registros DNS que Vercel indique.

Vercel ofrece un nivel gratuito con límites y condiciones que pueden cambiar; revisa los límites vigentes antes de abrir el sitio a muchos usuarios. Supabase también tiene cuotas y límites en su plan gratuito.

## 10. Antes de anunciar la web

- Reemplaza las IP de ejemplo por las direcciones reales del servidor.
- Añade los enlaces oficiales de Discord y tienda.
- Comprueba el registro, el inicio de sesión y la confirmación de correo.
- Prueba las políticas con una cuenta Usuario, Mod, Admin y Dueño.
- Asegúrate de que `.env.local` no esté en GitHub.
- Configura el dominio de producción en Supabase Auth.
- Realiza una prueba desde móvil y otra desde escritorio.

## Comandos

```powershell
npm run dev       # Desarrollo local
npm run lint      # Comprobación TypeScript
npm run build     # Compilación de producción
npm run start     # Servidor de producción local
```

**Nota:** las IP y enlaces de demostración son marcadores de posición. No anuncies el servidor hasta sustituirlos por los datos reales de Atlantis Network.
