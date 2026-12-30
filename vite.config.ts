import { defineConfig } from 'vite';
import { content } from './source/src/content.ts';

export default defineConfig({
  root: 'source',
  base: './',
  plugins: [{
    name: 'fienta-checkout',
    transformIndexHtml() {
      return [
        {
          tag: 'script',
          children: `window.fientaSettings = ${JSON.stringify({ background: 'transparent', border_radius: '0px', link_selector: 'a[data-ticket-link]' })};`,
          injectTo: 'head',
        },
        { tag: 'script', attrs: { src: content.links.embedScript, defer: true }, injectTo: 'body' },
      ];
    },
  }],
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    target: 'es2022',
  },
});
