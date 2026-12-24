import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins:[react()],
  server:{port:5173,proxy:{'/api':{target:process.env.ESTATEIQ_API_URL||'http://127.0.0.1:8000',rewrite:p=>p.slice(4)}}},
  build:{rollupOptions:{output:{manualChunks(id){
    if(!id.includes('node_modules'))return;
    if(/[/\\](react|react-dom|scheduler)[/\\]/.test(id))return 'react-vendor';
    if(/[/\\](framer-motion|motion-dom|motion-utils)[/\\]/.test(id))return 'motion-vendor';
    if(/[/\\](recharts|recharts-scale|victory-vendor|d3-[^/\\]+)[/\\]/.test(id))return 'charts-vendor';
    return 'shared-vendor';
  }}}}
});
