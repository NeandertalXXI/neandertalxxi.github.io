# ATENEA Avatar 1.0.0-beta.1

Un avatar visual que acompaña el audio de una conversación con ChatGPT. Incluye
ATENEA original y permite usar una imagen propia con movimiento labial aproximado.
No es otro asistente ni incorpora modelos de voz o IA independientes.

## Abrir la aplicación

Versión web: https://neandertalxxi.github.io/atenea/

En Edge o Chrome de escritorio, abrir ChatGPT en otra pestaña del mismo navegador,
activar su conversación por voz y pulsar **Conectar voz** en ATENEA. Elegir la
pestaña de ChatGPT y marcar **Compartir audio**. Puede usarse Avatar flotante
si el navegador lo admite. La aplicación no reproduce el sonido otra vez.

## Usar una foto o avatar propio

1. Abrir **Personalizar mi avatar** y cargar un PNG, JPG o WebP (hasta 8 MB).
2. Usar preferiblemente un rostro frontal y con la boca cerrada.
3. Marcar en la imagen las dos comisuras de la boca. No hace falta introducir números.
4. El ajuste se guarda en este navegador. Elegir **ATENEA original** para volver al avatar incluido.
5. **Exportar avatar** crea un archivo Mi_avatar.atenea.json con imagen y ajuste.
   Puede importarse en otro navegador o PC. Guardarlo de forma privada.
6. **Borrar mi avatar** elimina el guardado local; no elimina copias exportadas.

Una imagen estática tendrá apertura/cierre de boca aproximados; no se le añaden
parpadeos, giros de cabeza ni expresiones semánticas. No se convierte en un avatar 3D.

## Ejecutar localmente en Windows

Descargar y extraer el ZIP, cerrar otra ATENEA que use el puerto 55625 y ejecutar
en la carpeta de la aplicación:

```console
py -3 iniciar.py
```

Requiere Python 3 instalado, sin paquetes adicionales. No se incluye un lanzador
CMD descargado, para evitar el bloqueo observado con Control Inteligente de
Aplicaciones. Mantener activas las protecciones del sistema. Para cerrar el
servidor, Ctrl+C en su consola. La versión web no necesita Python ni instalación.

## Privacidad

- Las imágenes se leen, preparan y animan en el navegador; no se suben al servidor.
- Antes de guardarse se reducen a un máximo de 1024 píxeles por lado y se vuelven
  a codificar. Se guarda la imagen preparada, no el archivo de cámara original.
- IndexedDB conserva la imagen y la posición de boca en este navegador/origen.
  Si no está disponible, puede usarse la sesión actual y exportarse una copia.
- La captura de la pestaña se usa para medir audio. No se almacena ni se transcribe.
- El navegador pide vídeo para seleccionar la pestaña; esa pista se detiene sin analizar imágenes.
- Los permisos y la conversación de ChatGPT pertenecen a ChatGPT y requieren su conexión habitual.
- No se piden claves API, contraseñas ni acceso programático a la cuenta.

## Estado y límites

Beta pública. La base ATENEA original 3.3 RC2 fue confirmada como funcional por
su usuario en una Surface. La personalización de esta beta tiene pruebas
simuladas y necesita prueba real de imagen, guardado/importación, captura y
rendimiento en el navegador de cada equipo. No se afirma compatibilidad Android.

La boca debe permanecer cerrada sin audio y abrirse únicamente con señal recibida.
La barra **Audio recibido** ayuda a distinguir una captura sin señal de un problema
visual. Cualquier sonido de la pestaña compartida puede activarla. Las fotos pueden
presentar distorsiones o diferencias de color alrededor de la boca. La ventana
flotante depende de Document Picture-in-Picture.

## Comprobar el código

```console
python -m unittest discover -p "test_*.py" -v
node test_labios.cjs
node test_avatar_browser.cjs
node test_personalizar.cjs
```

Python estándar para las pruebas HTTP; Node.js solo para pruebas JavaScript, no
para usar ATENEA. Los tests del navegador y canvas usan dobles de prueba.

## Licencia y proyecto

GPL-3.0, coherente con el repositorio de NEANDERTAL XXI. Ver LICENSE y NOTICE.md.
Proyecto independiente, sin afiliación ni respaldo oficial de OpenAI o ChatGPT.
Las marcas visibles pertenecen a sus titulares. Las imágenes propias y sus
archivos exportados siguen siendo del usuario; usar material con permiso para ello.
