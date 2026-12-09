
import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Inventaire Pro',
    short_name: 'InventairePro',
    description: "Système Informatisé pour la Gestion d'Inventaire et l'Aide à la Décision en Restauration au Bénin.",
    start_url: '/',
    display: 'standalone',
    background_color: '#f8f9fa',
    theme_color: '#0a192f',
    icons: [
      {
        src: '/icon?size=192',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon?size=512',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
