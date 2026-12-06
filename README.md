# Aula Conecta

Proyecto: Red social educativa institucional

Quiero crear una aplicación web que funcione como una pequeña red social educativa privada para estudiantes de una institución educativa.

La aplicación debe tener un diseño moderno, minimalista, limpio y profesional. Quiero una interfaz visualmente agradable, inspirada en redes sociales modernas, pero sin elementos innecesarios.

1. Estructura general

La aplicación tendrá una única vista principal: el feed de publicaciones.

La distribución debe tener dos zonas principales:

Una columna lateral izquierda pequeña con la información del usuario que inició sesión.

Una sección central amplia donde se encuentra el formulario para publicar y el feed.

No quiero una barra lateral derecha ni paneles adicionales.

2. Perfil del usuario

En la parte superior de la columna izquierda debe aparecer una tarjeta pequeña con:

Fotografía de perfil.

Nombre del estudiante.

Nombre de usuario.

School ID.

Un botón o enlace para consultar la información completa del perfil.

Al pulsar sobre el perfil, debe aparecer una ventana emergente (modal o popover) con información adicional:

Fotografía de perfil.

Nombre completo.

Nombre de usuario.

School ID.

Institución educativa.

Esta ventana debe poder cerrarse fácilmente sin abandonar el feed ni perder su posición.

3. Espacio para crear publicaciones

En la parte superior del feed debe aparecer un formulario para crear publicaciones.

Debe permitir:

Escribir texto.

Adjuntar una fotografía.

Visualizar una vista previa de la fotografía antes de publicar.

Publicar el contenido mediante un botón.

El formulario debe tener un diseño sencillo y discreto.

4. Feed de publicaciones

Debajo del formulario debe aparecer un feed vertical con las publicaciones de los estudiantes.

Las publicaciones deben estar ordenadas cronológicamente, mostrando primero las más recientes.

Cada publicación debe incluir:

Fotografía de perfil del autor.

Nombre del autor.

Fecha y hora de publicación.

Texto de la publicación.

Fotografía adjunta, cuando exista.

Botón de Me gusta.

Cantidad de Me gusta.

Sección de comentarios.

5. Comentarios

Los comentarios deben aparecer dentro de cada publicación, no en una página independiente.

Cada publicación debe permitir:

Escribir un comentario.

Publicarlo.

Visualizar los comentarios existentes.

Mostrar el nombre del autor de cada comentario.

La sección debe ser compacta y visualmente integrada en la publicación.

6. Diseño visual

Quiero un diseño minimalista, con las siguientes características:

Fondo general gris muy claro o blanco.

Tarjetas de publicaciones blancas.

Bordes ligeramente redondeados.

Sombras muy suaves.

Tipografía moderna y legible.

Espaciado equilibrado.

Iconos sencillos.

Diseño adaptable a computadoras, tablets y teléfonos.

La columna del perfil debe ser discreta y no ocupar demasiado espacio. El feed debe ser el elemento visual principal.

7. Elementos que NO deben aparecer

No agregues:

Barra lateral derecha.

Upcoming Events o próximos eventos.

Lista de otros usuarios.

Usuarios conectados.

Mensajería privada.

Chat.

Bandeja de entrada.

Grupos.

Calendarios.

Notificaciones complejas.

Funciones adicionales que no haya solicitado.

8. Aspectos técnicos

Utiliza:

React.

JavaScript.

CSS o Tailwind CSS.

Una estructura de componentes reutilizables.

Por ahora, construye únicamente la interfaz y las interacciones básicas utilizando datos de ejemplo.

No conectes todavía Supabase ni implementes autenticación real. Quiero revisar primero el diseño y la estructura de la aplicación.

Organiza el código de forma clara para que posteriormente pueda conectar Supabase y aprender cómo funciona cada parte.

Objetivo: construir una red social educativa sencilla, con un feed cronológico, publicaciones con fotografías, comentarios, likes y un perfil de usuario accesible mediante una ventana emergente.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/7464e227-5be1-5297-a2a4-5573e28adac7).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
