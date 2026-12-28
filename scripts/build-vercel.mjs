import { build } from 'esbuild';

await build({
  entryPoints: ['server.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  packages: 'external',
  define: {
    'process.env.VERCEL': '"1"',
  },
  minifySyntax: true,
  outfile: 'api/index.js',
});
