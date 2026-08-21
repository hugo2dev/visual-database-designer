# Visual Database Designer

Herramienta visual para diseñar bases de datos relacionales en el navegador.

## Requisitos

- Node.js 20 o superior
- npm

## Scripts

```bash
npm run dev        # servidor de desarrollo
npm run lint       # ESLint
npm test           # Vitest (unitarias)
npm run test:e2e   # Playwright
npm run typecheck  # TypeScript estricto
npm run build      # compilación de producción
```

## Alcance de la primera fase

- Lienzo infinito con tablas como nodos de React Flow
- Columnas, claves y relaciones
- Autoguardado en `localStorage`
- Importar/exportar JSON
- Deshacer / rehacer

No hay backend, autenticación ni conexión a motores SQL en esta fase.

## Arquitectura

Las decisiones están documentadas en [`docs/architecture.md`](docs/architecture.md).
