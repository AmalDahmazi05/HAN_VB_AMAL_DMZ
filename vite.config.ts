import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'node:path';

/**
 * SEO : remplace %VITE_SITE_URL% dans index.html et génère sitemap.xml + robots.txt
 * à partir de l'URL publique du site (variable VITE_SITE_URL).
 */
function seo(siteUrl: string): Plugin {
  const pages = ['/', '/inscription', '/connexion', '/confidentialite'];
  return {
    name: 'hanvb-seo',
    transformIndexHtml: (html) => html.replaceAll('%VITE_SITE_URL%', siteUrl),
    generateBundle() {
      const today = new Date().toISOString().slice(0, 10);
      const urls = pages
        .map((p) => `  <url><loc>${siteUrl}${p}</loc><lastmod>${today}</lastmod>` +
          `<xhtml:link rel="alternate" hreflang="fr" href="${siteUrl}${p}"/>` +
          `<xhtml:link rel="alternate" hreflang="ar" href="${siteUrl}${p}?lang=ar"/></url>`)
        .join('\n');
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n` });
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /espace\nSitemap: ${siteUrl}/sitemap.xml\n` });
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const siteUrl = (env.VITE_SITE_URL || 'https://hanvb.ma').replace(/\/$/, '');
  return {
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  plugins: [
    react(),
    seo(siteUrl),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'HANVB – Hilal Athlétique Nador Volley-ball',
        short_name: 'HANVB',
        description: 'Club de volley-ball de Nador – Le volley-ball, notre passion',
        lang: 'fr',
        dir: 'ltr',
        theme_color: '#14573A',
        background_color: '#0a1f15',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Le navigateur n'est JAMAIS la base de données : seules les ressources statiques
        // sont mises en cache. Les appels Supabase passent toujours par le réseau.
        globPatterns: ['**/*.{js,css,html,woff2,png,svg,webp}'],
        globIgnores: ['**/images/*-1600.*', '**/documents/**'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/documents\//],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.hostname.endsWith('supabase.co') || url.pathname.startsWith('/rest/') || url.pathname.startsWith('/storage/'),
            handler: 'NetworkOnly',
          },
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/images/'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'hanvb-images', expiration: { maxEntries: 80 } },
          },
        ],
      },
    }),
  ],
  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        // Découpage des dépendances lourdes en fichiers séparés (cache navigateur)
        manualChunks(id: string) {
          if (!id.includes('node_modules')) return undefined;
          if (/[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(id)) return 'react';
          if (id.includes('framer-motion') || id.includes('motion-dom') || id.includes('motion-utils')) return 'motion';
          if (id.includes('@supabase')) return 'supabase';
          return undefined;
        },
      },
    },
  },
};
});
