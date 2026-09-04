export interface TutorialStep {
  id: string;
  kicker: string;
  title: string;
  body: string;
  tip?: string;
  image?: {
    src: string;
    alt: string;
  };
  shortcuts?: { keys: string; label: string }[];
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: "lienzo",
    kicker: "El escenario",
    title: "El lienzo es tu mapa",
    body: "Olvídate de scripts interminables. Aquí el esquema se ve: cada recuadro es una tabla, las líneas son relaciones y el inspector de la derecha cuenta la historia del elemento que toques. Todo vive en tu navegador hasta que lo exportes.",
    tip: "Rueda del ratón para zoom. Arrastra el fondo vacío para moverte.",
    image: {
      src: "/tutorial/tutorial-01-lienzo.png",
      alt: "Lienzo con tablas Cliente y Pedido unidas por una línea",
    },
  },
  {
    id: "tabla",
    kicker: "Las fichas",
    title: "Primero, suelta una tabla",
    body: "Pulsa Agregar tabla. Aparece una ficha nueva: arrástrala por el título (como si fuera una carta). El color del encabezado te ayuda a reconocerla de un vistazo cuando el lienzo se llene.",
    tip: "Ctrl+D duplica la tabla seleccionada. Ideal para copiar una estructura parecida.",
    image: {
      src: "/tutorial/tutorial-02-tabla.png",
      alt: "Botón Agregar tabla y una ficha de tabla nueva",
    },
  },
  {
    id: "columnas",
    kicker: "El inspector",
    title: "Las columnas se editan a la derecha",
    body: "Haz clic en una tabla. El panel derecho es tu taller: nombre, color, tipos de dato, clave primaria y nulos. Piensa cada fila como un campo de la base. No hace falta abrir otra ventana.",
    tip: "Selecciona una columna y usa Ctrl+C, Ctrl+X y Ctrl+V para copiar, cortar y pegar campos.",
    image: {
      src: "/tutorial/tutorial-03-columnas.png",
      alt: "Tabla con columnas e inspector de propiedades",
    },
  },
  {
    id: "relacion",
    kicker: "El cableado",
    title: "Une columnas, no tablas a ciegas",
    body: "Cada columna tiene un conector. Arrastra desde un puntito hasta el puntito de otra columna (en otra tabla o en la misma). Acabas de crear una clave foránea. Por defecto es uno a muchos; haz clic en la línea para cambiar el tipo.",
    tip: "Si el cable no engancha, apunta al círculo de la columna, no al borde de la tabla.",
    image: {
      src: "/tutorial/tutorial-04-relacion.png",
      alt: "Arrastre de un conector entre dos tablas",
    },
  },
  {
    id: "puente",
    kicker: "Tráfico de líneas",
    title: "Si se cruzan, una pasa por encima",
    body: "Las líneas se desvían solas para no atravesar tablas. Cuando dos caminos se cruzan, la de arriba hace un puentecito (como en un circuito). Si van pegadas y paralelas, se separan para que no se tapen.",
    tip: "La relación seleccionada siempre gana y se dibuja encima del resto.",
    image: {
      src: "/tutorial/tutorial-05-puente.png",
      alt: "Dos líneas que se cruzan con un puente en la de arriba",
    },
  },
  {
    id: "grupo",
    kicker: "Territorios",
    title: "Encapsula por unidad de negocio",
    body: "¿Ventas por un lado, inventario por otro? Selecciona tablas y pulsa Encapsular. Sale un contenedor que no tapa las fichas: puedes moverlo, cambiarle el tamaño desde el título y meter o sacar tablas.",
    tip: "En Capas (izquierda) arrastra tablas a un grupo, o usa Ctrl+clic para llevar varias a la vez.",
    image: {
      src: "/tutorial/tutorial-06-grupo.png",
      alt: "Contenedor Ventas agrupando tablas Cliente y Pedido",
    },
  },
  {
    id: "guardar",
    kicker: "La maleta",
    title: "Entra SQL, sale SQL (o JSON)",
    body: "Importar SQL lee CREATE TABLE y claves foráneas de uno o varios .sql. Importar JSON recupera un diseño de esta app. Exportar JSON es tu copia de seguridad. El botón de base de datos genera script para PostgreSQL, MySQL, SQL Server u Oracle.",
    tip: "No hay nube: si cierras sin exportar, puedes perder el trabajo. JSON es el recuerdo completo del lienzo.",
    image: {
      src: "/tutorial/tutorial-07-guardar.png",
      alt: "Iconos de importar y exportar JSON, SQL y base de datos",
    },
  },
  {
    id: "imagen",
    kicker: "Foto del esquema",
    title: "Saca una imagen para documentar",
    body: "¿Hay que pegarlo en un Word, Confluence o un correo? El botón de imagen exporta el diagrama visual completo: PNG para documentos y presentaciones, SVG si quieres vector nítido. Recorta el lienzo a tus tablas, con el tema que tengas activo (prueba Papel o Pizarra).",
    tip: "Cambia el tema antes de exportar: Papel queda muy bien en PDFs; Oscuro o Pizarra, en diapositivas.",
    image: {
      src: "/tutorial/tutorial-08-imagen.png",
      alt: "Diagrama visual exportado como imagen PNG o SVG",
    },
  },
  {
    id: "atajos",
    kicker: "Manos rápidas",
    title: "Atajos para no soltar el teclado",
    body: "Cuando ya te suelte el lienzo, estos atajos te ahorran viajes al ratón. Si estás escribiendo en un campo, el editor no los intercepta (salvo copiar columnas).",
    shortcuts: [
      { keys: "Ctrl+Z", label: "Deshacer" },
      { keys: "Ctrl+Y", label: "Rehacer" },
      { keys: "Ctrl+D", label: "Duplicar tabla" },
      { keys: "Supr", label: "Eliminar selección" },
      { keys: "Ctrl+C / X / V", label: "Columnas" },
    ],
  },
];
