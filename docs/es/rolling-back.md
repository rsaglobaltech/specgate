<!-- translation-of: 484bb5bc764f -->
# Volver atrás una versión

Si una versión publicada resulta mala, devuelve la última buena a quien instale Specgate:
**Actions → Roll back a release → Run workflow**, con la versión a la que volver, la versión que falla y el
motivo que leerá la gente.

1. Ejecútalo tal cual: un simulacro comprueba que las dos versiones existen y que la buena se instala, y dice qué cambiaría.
2. Ejecútalo otra vez con **dry run** desactivado. npm, GitHub Packages, la imagen de Docker y la versión de
   GitHub apuntan a la buena como `latest`, y npm avisa a quien instale la mala.

No se borra nada, y un número publicado no se vuelve a usar: la corrección sale como la versión siguiente. Quien
ya instaló la mala tiene que cambiarla.
