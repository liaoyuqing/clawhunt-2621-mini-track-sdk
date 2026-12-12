import { nodeResolve } from '@rollup/plugin-node-resolve';
import terser from '@rollup/plugin-terser';

/**
 * Production build: NODE_ENV is pinned to "production" before terser runs, so
 * every development-only branch (console validation warnings) is folded away
 * and cannot ship in the bundle.
 */
const pinProductionEnv = () => ({
  name: 'pin-production-env',
  transform(code) {
    if (!code.includes('process.env.NODE_ENV')) return null;
    return { code: code.split('process.env.NODE_ENV').join(JSON.stringify('production')), map: null };
  },
});

export default {
  input: '.build/index.js',
  plugins: [
    nodeResolve({ extensions: ['.js'] }),
    pinProductionEnv(),
    terser({
      compress: { passes: 3 },
      mangle: true,
      format: { comments: false },
    }),
  ],
  output: [
    { file: 'dist/index.min.js', format: 'cjs', exports: 'named', sourcemap: false },
    { file: 'dist/index.esm.min.js', format: 'es', sourcemap: false },
  ],
};
