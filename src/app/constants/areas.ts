export const AREAS_EMPRESA = [
  'Proyectos',
  'Cuentas por cobrar',
  'Licitaciones',
  'Entregas',
  'Compras y Cotizaciones',
  'Compras finales'
] as const;

export type AreaEmpresa = typeof AREAS_EMPRESA[number];