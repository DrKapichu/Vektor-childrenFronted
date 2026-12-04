import { defineConfig, normalizePath } from 'vite';
import { viteStaticCopy } from 'vite-plugin-static-copy'

export default defineConfig({
	plugins: [
      viteStaticCopy({
      targets: [
        {
          src: normalizePath('./static/*'), // Path to target file
          dest: ''           // Destination folder inside dist/
        },
        {
          src: normalizePath('./manifest.json'), // Path to target file
          dest: ''           // Destination folder inside dist/
        },
      ]
    })  
    ],
	server: {
		port: 5173,
		strictPort: false,
	},
    base: "",
    build: {
        target: "esnext",
        rollupOptions: {
            output: {
                entryFileNames: 'assets/plugin-[hash].js',
                chunkFileNames: 'assets/chunk-[hash].js',
            }
        }
    }
});
