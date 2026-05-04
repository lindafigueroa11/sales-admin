# Arquitectura framework-first

## Capas

- `app/`: rutas y layouts de Next.js App Router.
- `src/domains/*`: tipos y servicios por dominio.
- `src/application/*`: reglas de orquestacion de UI, auth y navegacion.
- `src/infrastructure/*`: adaptadores tecnicos, cliente HTTP y acceso externo.
- `src/shared/*`: reservado para componentes/utilidades transversales.

## Reglas operativas

- Las pantallas consumen servicios de dominio o casos de uso de `application`.
- No se permite importar infraestructura directamente desde screens.
- Permisos y rutas protegidas se definen en `src/application/navigation/routes.ts`.
- Todas las rutas protegidas deben estar registradas en App Router bajo `app/(protected)`.

## Checklist para nuevos modulos

1. Crear carpeta en `src/domains/<dominio>/types.ts`.
2. Implementar servicios en `src/domains/<dominio>/services`.
3. Registrar rutas y permisos en `src/application/navigation/routes.ts` si aplica.
4. Exponer pantalla en `app/(protected)/.../page.tsx`.
5. Agregar pruebas unitarias o de integracion minima.
