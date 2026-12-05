import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site-url';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/registro'],
        disallow: [
          '/dashboard',
          '/pos',
          '/caja',
          '/ventas',
          '/clientes',
          '/inventario',
          '/productos',
          '/compras',
          '/proveedores',
          '/controlados',
          '/reportes',
          '/usuarios',
          '/configuracion',
          '/perfil',
          '/superadmin',
          '/sin-acceso',
          '/offline',
          '/login',
          '/api/',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
