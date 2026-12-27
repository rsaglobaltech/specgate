<!-- translation-of: 725a0f8fa22b -->
# Volver atrás una versión

Si una versión publicada resulta mala, devuelve la última buena a quien instale Specgate:
**Actions → Roll back a release → Run workflow**, con la versión a la que volver, la versión que falla y el
motivo que leerá la gente.

1. Ejecútalo tal cual: un simulacro comprueba que las dos versiones existen y que la buena se instala, y dice qué
   cambiaría. Su resumen trae los dos comandos de npm del paso siguiente, listos para copiar.
2. Un dueño del paquete en npm los ejecuta en su máquina, con su segundo factor. Desde ese momento
   `npm install` da la versión buena, y npm avisa a quien instale la mala:

   ```bash
   npm dist-tag add @rsaglobaltech/specgate@<buena> latest
   npm deprecate @rsaglobaltech/specgate@<mala> "<motivo> Use <buena>."
   ```

3. Ejecútalo otra vez con **dry run** desactivado. GitHub Packages, la imagen de Docker y la versión de GitHub
   apuntan a la buena como `latest`. Se detiene, sin cambiar nada, si npm todavía no da la buena.

La vuelta atrás no recibe ningún token de npm: npm solo deja actuar sin él al workflow que publica, y no para marcar una versión como obsoleta.

No se borra nada, y un número publicado no se vuelve a usar: la corrección sale como la versión siguiente. Quien
ya instaló la mala tiene que cambiarla.
