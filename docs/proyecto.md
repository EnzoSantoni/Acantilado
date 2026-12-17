# Qué estamos haciendo y por qué

Basado en la explicación que mandó Abril. Si otro documento contradice a este en el *por qué*, manda este.

## El problema

Abril tiene la novela escrita a dos tercios. No va a estar terminada por varios meses, pero quiere tener lectores ya: tener gente esperando el capítulo siguiente es lo que la va a hacer terminarla.

Una novela sin terminar no se puede mostrar como si estuviera terminada. Alguien entra, lee tres capítulos, llega al final y siente que la página está rota o que le vendieron humo.

## La solución: una novela por entregas

En el siglo XIX las novelas no salían como libro terminado: salían por entregas. El autor publicaba un cuaderno por mes, de dos o tres capítulos, la gente lo leía y esperaba el del mes siguiente. Así salieron casi todas las novelas que hoy están en los estantes.

En una novela por entregas, que no esté terminada no es un defecto: es el formato. "Entrega I" promete una segunda, y nadie se siente estafado porque desde el principio sabe en qué se mete.

Por eso el sitio deja de ser una landing con capítulos y pasa a ser **un índice de entregas**: cuáles ya salieron (con su fecha), cuál viene (y en qué mes) y cuáles todavía no están escritas. Eso último va escrito así, literal, en la página: muestra que hay alguien escribiendo ahí adentro ahora mismo.

## El colofón

En los libros antiguos, el colofón era la nota del final que decía dónde, cuándo y cuántos ejemplares se imprimieron. Acá va al final de cada entrega y dice cuántas hojas numeradas se repartieron en mano y en qué noche. Abril reparte papeles numerados ("Ejemplar 37 de 200, Noche de las Librerías, 19 de diciembre") y el colofón de la web registra esa noche: quien tiene el papel entra y encuentra su noche.

## Tres cosas para tener en la cabeza

1. **Los QR viejos no se rompen.** Hay códigos pegados en la calle que apuntan a rutas del sitio viejo. Si esas rutas dejan de responder, esos papeles quedan muertos. Ahora redirigen a la portada.
2. **La obra va en archivos de contenido, no en los componentes.** Abril publica una entrega por mes y corrige texto todo el tiempo. Publicar tiene que ser agregar archivos y una entrada de metadatos; corregir, editar un archivo de texto.
3. **Lo antiguo es estructura, no decoración.** Un fondo sepia y papel arrugado arruinan el sitio y se leen pésimo en el celular. La vista de lectura es limpia y moderna: alguien la va a leer parado en Corrientes a las once de la noche.

## Fechas

- **Sábado 19 de diciembre de 2026, Noche de las Librerías (avenida Corrientes):** sale la Entrega I. Esa noche se reparten 200 hojas numeradas y señaladores que apuntan a `acantilado.netlify.app` (la raíz). La portada nueva tiene que estar publicada antes.
- La URL `acantilado.netlify.app` no puede cambiar nunca: está impresa.

## Quién decide qué

- **Abril:** los textos, la estética, qué se publica y cuándo.
- **Enzo:** las decisiones técnicas, qué entra a `main` y cuándo se publica.
- **Claude:** implementa lo que está definido. Lo que no está definido y no es técnico y reversible va a `docs/progreso.md`, en "Esperando a Enzo".
