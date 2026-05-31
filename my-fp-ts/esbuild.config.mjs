import * as esbuild from 'esbuild'

await esbuild.build({
  platform: 'node',
  bundle: false,
  entryPoints: ['src/**/*'],
  outdir: 'dist',
  outExtension: {
    '.js': '.cjs',
  },
})
