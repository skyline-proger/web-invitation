import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '');
    const apiPort = process.env.PORT || env.PORT || 3000;

    return {
        plugins: [react()],
        resolve: {
            alias: {
                '@': path.resolve(__dirname, './src'),
            },
        },
        server: {
            proxy: {
                '/api': {
                    target: `http://localhost:${apiPort}`,
                    changeOrigin: true,
                },
            },
        },
        build: {
            // Enable minification
            minify: 'terser',
            terserOptions: {
                compress: {
                    drop_console: true, // Remove console.logs in production
                    drop_debugger: true,
                },
            },
            // Optimize chunk splitting
            rollupOptions: {
                output: {
                    manualChunks: {
                        // Separate vendor chunks
                        'react-vendor': ['react', 'react-dom', 'react-router-dom'],
                        'animation-vendor': ['framer-motion'],
                        'query-vendor': ['@tanstack/react-query'],
                        'ui-vendor': ['lucide-react', 'react-confetti'],
                    },
                },
            },
            // Target modern browsers for smaller bundle
            target: 'es2015',
            // Increase chunk size warning limit
            chunkSizeWarningLimit: 1000,
            // Enable CSS code splitting
            cssCodeSplit: true,
        },
        // Optimize dependencies
        optimizeDeps: {
            include: [
                'react',
                'react-dom',
                'react-router-dom',
                'framer-motion',
                '@tanstack/react-query',
            ],
        },
    };
});