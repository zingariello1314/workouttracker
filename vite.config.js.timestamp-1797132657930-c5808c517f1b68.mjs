// vite.config.js
import { defineConfig } from "file:///c:/Users/zinga/Desktop/momentum/node_modules/vite/dist/node/index.js";
import react from "file:///c:/Users/zinga/Desktop/momentum/node_modules/@vitejs/plugin-react/dist/index.js";
import path from "path";
import fs from "fs";
import { execSync } from "child_process";
var __vite_injected_original_dirname = "c:\\Users\\zinga\\Desktop\\momentum";
function resolveBuildId() {
  if (process.env.VITE_BUILD_ID)
    return process.env.VITE_BUILD_ID;
  try {
    const sha = execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
    return `${sha}-${Date.now().toString(36)}`;
  } catch {
    return `local-${Date.now().toString(36)}`;
  }
}
var BUILD_ID = resolveBuildId();
function bankMediaPlugin() {
  const root = path.resolve(__vite_injected_original_dirname, "dossiergifs");
  const mount = (server) => {
    server.middlewares.use((req, res, next) => {
      const raw = req.url || "";
      if (!raw.startsWith("/bank-media/"))
        return next();
      let rel = raw.slice("/bank-media/".length).split("?")[0];
      try {
        rel = decodeURIComponent(rel);
      } catch {
        return next();
      }
      const file = path.resolve(root, rel);
      const fromRoot = path.relative(root, file);
      if (fromRoot.startsWith("..") || path.isAbsolute(fromRoot))
        return next();
      if (!fs.existsSync(file) || !fs.statSync(file).isFile())
        return next();
      const stat = fs.statSync(file);
      const ext = path.extname(file).toLowerCase();
      const types = { ".gif": "image/gif", ".mp4": "video/mp4", ".webp": "image/webp" };
      const type = types[ext] || "application/octet-stream";
      const range = req.headers.range;
      if (range) {
        const [startText, endText] = range.replace(/bytes=/, "").split("-");
        const start = Number.parseInt(startText, 10);
        const end = endText ? Number.parseInt(endText, 10) : stat.size - 1;
        if (Number.isNaN(start) || Number.isNaN(end) || start > end)
          return next();
        res.writeHead(206, {
          "Content-Range": `bytes ${start}-${end}/${stat.size}`,
          "Accept-Ranges": "bytes",
          "Content-Length": end - start + 1,
          "Content-Type": type
        });
        fs.createReadStream(file, { start, end }).pipe(res);
        return;
      }
      res.setHeader("Content-Type", type);
      res.setHeader("Accept-Ranges", "bytes");
      res.setHeader("Content-Length", stat.size);
      fs.createReadStream(file).pipe(res);
    });
  };
  return {
    name: "bank-media",
    configureServer: mount,
    configurePreviewServer: mount
  };
}
var vite_config_default = defineConfig({
  plugins: [react(), bankMediaPlugin()],
  define: {
    "import.meta.env.VITE_BUILD_ID": JSON.stringify(BUILD_ID)
  },
  resolve: {
    alias: {
      // ✅ CORRECTION : Forcer une seule instance de Three.js pour éviter les warnings
      // Résout tous les imports de 'three' vers la même instance
      "three": path.resolve(__vite_injected_original_dirname, "node_modules/three"),
      // Forcer aussi les imports depuis @splinetool vers la même instance
      "@splinetool/runtime": path.resolve(__vite_injected_original_dirname, "node_modules/@splinetool/runtime")
    },
    dedupe: [
      "three",
      "@splinetool/runtime",
      "@splinetool/react-spline"
    ]
    // Dédupliquer Three.js et Spline si importés plusieurs fois
  },
  server: {
    port: 3001,
    // Spotify OAuth exige http://127.0.0.1:PORT/... ; sans ça, Vite peut n’écouter que sur ::1 / « localhost »
    // et le navigateur refuse la connexion sur 127.0.0.1 (ERR_CONNECTION_REFUSED).
    host: "0.0.0.0",
    open: true,
    allowedHosts: [
      "unadventuring-recognizably-felecia.ngrok-free.dev"
    ],
    proxy: {
      "/api/garmin": {
        target: "http://localhost:3031",
        changeOrigin: true,
        secure: false
      },
      // ✅ FIX CORS : Proxy pour Yahoo Finance pour contourner les erreurs CORS
      "/api/yahoo-finance": {
        target: "https://query1.finance.yahoo.com",
        changeOrigin: true,
        secure: true,
        rewrite: (path2) => {
          const newPath = path2.replace(/^\/api\/yahoo-finance/, "");
          console.log(`[Proxy] Rewriting ${path2} to ${newPath}`);
          return newPath;
        },
        configure: (proxy, _options) => {
          proxy.on("error", (err, _req, _res) => {
            console.error("[Proxy] Yahoo Finance proxy error", err);
          });
          proxy.on("proxyReq", (proxyReq, req, _res) => {
            proxyReq.setHeader("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36");
            proxyReq.setHeader("Accept", "application/json");
            console.log(`[Proxy] Proxying request to: ${proxyReq.path}`);
          });
          proxy.on("proxyRes", (proxyRes, req, res) => {
            console.log(`[Proxy] Response status: ${proxyRes.statusCode} for ${req.url}`);
          });
        }
      },
      // Proxy BookFinder / Z-Library API (backend FastAPI sur 8000)
      "/api/zlib": {
        target: "http://localhost:8000",
        changeOrigin: true,
        rewrite: (path2) => path2.replace(/^\/api\/zlib/, "")
      },
      "/api/app-lock": {
        target: "http://localhost:8000",
        changeOrigin: true,
        rewrite: (path2) => path2.replace(/^\/api\/app-lock/, "/app-lock")
      },
      // GitHub OAuth + GraphQL (FastAPI zlib_server — même port 8000)
      "/api/github": {
        target: "http://localhost:8000",
        changeOrigin: true
      }
    }
  },
  // S'assurer que le Service Worker est servi correctement
  publicDir: "public",
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "prop-types",
      "lucide-react",
      "recharts",
      "react-window",
      "pako",
      "framer-motion",
      "@hello-pangea/dnd",
      "three",
      "three/examples/jsm/controls/OrbitControls.js",
      "three/examples/jsm/environments/RoomEnvironment.js",
      "three/examples/jsm/utils/BufferGeometryUtils.js",
      "@react-three/fiber",
      "@react-three/drei",
      "@splinetool/react-spline",
      "@splinetool/runtime"
    ],
    // ✅ CORRECTION : Forcer la re-optimisation seulement si nécessaire
    // Retirer 'force: true' après le premier build réussi pour améliorer les performances
    // force: true, // Décommenter seulement si les warnings persistent après nettoyage du cache
    esbuildOptions: {
      // Forcer la résolution de Three.js vers une seule instance
      resolveExtensions: [".js", ".jsx", ".ts", ".tsx"],
      // ✅ CORRECTION : Forcer toutes les dépendances à utiliser la même version de Three.js
      plugins: []
    }
  },
  build: {
    // ✅ CORRECTION : Forcer la déduplication lors du build + CJS interop pour React
    commonjsOptions: {
      include: [/node_modules/],
      transformMixedEsModules: true,
      defaultIsModuleExports: "auto"
    },
    rollupOptions: {
      output: {
        // ✅ CORRECTION : Grouper Three.js dans un chunk séparé pour éviter duplication
        manualChunks: {
          "three": ["three"],
          "spline": ["@splinetool/react-spline", "@splinetool/runtime"]
        }
      }
    }
  }
});
export {
  vite_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcuanMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCJjOlxcXFxVc2Vyc1xcXFx6aW5nYVxcXFxEZXNrdG9wXFxcXG1vbWVudHVtXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCJjOlxcXFxVc2Vyc1xcXFx6aW5nYVxcXFxEZXNrdG9wXFxcXG1vbWVudHVtXFxcXHZpdGUuY29uZmlnLmpzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ltcG9ydF9tZXRhX3VybCA9IFwiZmlsZTovLy9jOi9Vc2Vycy96aW5nYS9EZXNrdG9wL21vbWVudHVtL3ZpdGUuY29uZmlnLmpzXCI7aW1wb3J0IHsgZGVmaW5lQ29uZmlnIH0gZnJvbSAndml0ZSdcclxuaW1wb3J0IHJlYWN0IGZyb20gJ0B2aXRlanMvcGx1Z2luLXJlYWN0J1xyXG5pbXBvcnQgcGF0aCBmcm9tICdwYXRoJ1xyXG5pbXBvcnQgZnMgZnJvbSAnZnMnXHJcbmltcG9ydCB7IGV4ZWNTeW5jIH0gZnJvbSAnY2hpbGRfcHJvY2VzcydcclxuXHJcbmZ1bmN0aW9uIHJlc29sdmVCdWlsZElkKCkge1xyXG4gIGlmIChwcm9jZXNzLmVudi5WSVRFX0JVSUxEX0lEKSByZXR1cm4gcHJvY2Vzcy5lbnYuVklURV9CVUlMRF9JRFxyXG4gIHRyeSB7XHJcbiAgICBjb25zdCBzaGEgPSBleGVjU3luYygnZ2l0IHJldi1wYXJzZSAtLXNob3J0IEhFQUQnLCB7IGVuY29kaW5nOiAndXRmOCcgfSkudHJpbSgpXHJcbiAgICByZXR1cm4gYCR7c2hhfS0ke0RhdGUubm93KCkudG9TdHJpbmcoMzYpfWBcclxuICB9IGNhdGNoIHtcclxuICAgIHJldHVybiBgbG9jYWwtJHtEYXRlLm5vdygpLnRvU3RyaW5nKDM2KX1gXHJcbiAgfVxyXG59XHJcblxyXG5jb25zdCBCVUlMRF9JRCA9IHJlc29sdmVCdWlsZElkKClcclxuXHJcbmZ1bmN0aW9uIGJhbmtNZWRpYVBsdWdpbigpIHtcclxuICBjb25zdCByb290ID0gcGF0aC5yZXNvbHZlKF9fZGlybmFtZSwgJ2Rvc3NpZXJnaWZzJylcclxuICBjb25zdCBtb3VudCA9IChzZXJ2ZXIpID0+IHtcclxuICAgIHNlcnZlci5taWRkbGV3YXJlcy51c2UoKHJlcSwgcmVzLCBuZXh0KSA9PiB7XHJcbiAgICAgIGNvbnN0IHJhdyA9IHJlcS51cmwgfHwgJydcclxuICAgICAgaWYgKCFyYXcuc3RhcnRzV2l0aCgnL2JhbmstbWVkaWEvJykpIHJldHVybiBuZXh0KClcclxuICAgICAgbGV0IHJlbCA9IHJhdy5zbGljZSgnL2JhbmstbWVkaWEvJy5sZW5ndGgpLnNwbGl0KCc/JylbMF1cclxuICAgICAgdHJ5IHsgcmVsID0gZGVjb2RlVVJJQ29tcG9uZW50KHJlbCkgfSBjYXRjaCB7IHJldHVybiBuZXh0KCkgfVxyXG4gICAgICBjb25zdCBmaWxlID0gcGF0aC5yZXNvbHZlKHJvb3QsIHJlbClcclxuICAgICAgY29uc3QgZnJvbVJvb3QgPSBwYXRoLnJlbGF0aXZlKHJvb3QsIGZpbGUpXHJcbiAgICAgIGlmIChmcm9tUm9vdC5zdGFydHNXaXRoKCcuLicpIHx8IHBhdGguaXNBYnNvbHV0ZShmcm9tUm9vdCkpIHJldHVybiBuZXh0KClcclxuICAgICAgaWYgKCFmcy5leGlzdHNTeW5jKGZpbGUpIHx8ICFmcy5zdGF0U3luYyhmaWxlKS5pc0ZpbGUoKSkgcmV0dXJuIG5leHQoKVxyXG4gICAgICBjb25zdCBzdGF0ID0gZnMuc3RhdFN5bmMoZmlsZSlcclxuICAgICAgY29uc3QgZXh0ID0gcGF0aC5leHRuYW1lKGZpbGUpLnRvTG93ZXJDYXNlKClcclxuICAgICAgY29uc3QgdHlwZXMgPSB7ICcuZ2lmJzogJ2ltYWdlL2dpZicsICcubXA0JzogJ3ZpZGVvL21wNCcsICcud2VicCc6ICdpbWFnZS93ZWJwJyB9XHJcbiAgICAgIGNvbnN0IHR5cGUgPSB0eXBlc1tleHRdIHx8ICdhcHBsaWNhdGlvbi9vY3RldC1zdHJlYW0nXHJcbiAgICAgIGNvbnN0IHJhbmdlID0gcmVxLmhlYWRlcnMucmFuZ2VcclxuICAgICAgaWYgKHJhbmdlKSB7XHJcbiAgICAgICAgY29uc3QgW3N0YXJ0VGV4dCwgZW5kVGV4dF0gPSByYW5nZS5yZXBsYWNlKC9ieXRlcz0vLCAnJykuc3BsaXQoJy0nKVxyXG4gICAgICAgIGNvbnN0IHN0YXJ0ID0gTnVtYmVyLnBhcnNlSW50KHN0YXJ0VGV4dCwgMTApXHJcbiAgICAgICAgY29uc3QgZW5kID0gZW5kVGV4dCA/IE51bWJlci5wYXJzZUludChlbmRUZXh0LCAxMCkgOiBzdGF0LnNpemUgLSAxXHJcbiAgICAgICAgaWYgKE51bWJlci5pc05hTihzdGFydCkgfHwgTnVtYmVyLmlzTmFOKGVuZCkgfHwgc3RhcnQgPiBlbmQpIHJldHVybiBuZXh0KClcclxuICAgICAgICByZXMud3JpdGVIZWFkKDIwNiwge1xyXG4gICAgICAgICAgJ0NvbnRlbnQtUmFuZ2UnOiBgYnl0ZXMgJHtzdGFydH0tJHtlbmR9LyR7c3RhdC5zaXplfWAsXHJcbiAgICAgICAgICAnQWNjZXB0LVJhbmdlcyc6ICdieXRlcycsXHJcbiAgICAgICAgICAnQ29udGVudC1MZW5ndGgnOiBlbmQgLSBzdGFydCArIDEsXHJcbiAgICAgICAgICAnQ29udGVudC1UeXBlJzogdHlwZVxyXG4gICAgICAgIH0pXHJcbiAgICAgICAgZnMuY3JlYXRlUmVhZFN0cmVhbShmaWxlLCB7IHN0YXJ0LCBlbmQgfSkucGlwZShyZXMpXHJcbiAgICAgICAgcmV0dXJuXHJcbiAgICAgIH1cclxuICAgICAgcmVzLnNldEhlYWRlcignQ29udGVudC1UeXBlJywgdHlwZSlcclxuICAgICAgcmVzLnNldEhlYWRlcignQWNjZXB0LVJhbmdlcycsICdieXRlcycpXHJcbiAgICAgIHJlcy5zZXRIZWFkZXIoJ0NvbnRlbnQtTGVuZ3RoJywgc3RhdC5zaXplKVxyXG4gICAgICBmcy5jcmVhdGVSZWFkU3RyZWFtKGZpbGUpLnBpcGUocmVzKVxyXG4gICAgfSlcclxuICB9XHJcbiAgcmV0dXJuIHtcclxuICAgIG5hbWU6ICdiYW5rLW1lZGlhJyxcclxuICAgIGNvbmZpZ3VyZVNlcnZlcjogbW91bnQsXHJcbiAgICBjb25maWd1cmVQcmV2aWV3U2VydmVyOiBtb3VudFxyXG4gIH1cclxufVxyXG5cclxuLy8gaHR0cHM6Ly92aXRlanMuZGV2L2NvbmZpZy9cclxuZXhwb3J0IGRlZmF1bHQgZGVmaW5lQ29uZmlnKHtcclxuICBwbHVnaW5zOiBbcmVhY3QoKSwgYmFua01lZGlhUGx1Z2luKCldLFxyXG4gIGRlZmluZToge1xyXG4gICAgJ2ltcG9ydC5tZXRhLmVudi5WSVRFX0JVSUxEX0lEJzogSlNPTi5zdHJpbmdpZnkoQlVJTERfSUQpXHJcbiAgfSxcclxuICByZXNvbHZlOiB7XHJcbiAgICBhbGlhczoge1xyXG4gICAgICAvLyBcdTI3MDUgQ09SUkVDVElPTiA6IEZvcmNlciB1bmUgc2V1bGUgaW5zdGFuY2UgZGUgVGhyZWUuanMgcG91ciBcdTAwRTl2aXRlciBsZXMgd2FybmluZ3NcclxuICAgICAgLy8gUlx1MDBFOXNvdXQgdG91cyBsZXMgaW1wb3J0cyBkZSAndGhyZWUnIHZlcnMgbGEgbVx1MDBFQW1lIGluc3RhbmNlXHJcbiAgICAgICd0aHJlZSc6IHBhdGgucmVzb2x2ZShfX2Rpcm5hbWUsICdub2RlX21vZHVsZXMvdGhyZWUnKSxcclxuICAgICAgLy8gRm9yY2VyIGF1c3NpIGxlcyBpbXBvcnRzIGRlcHVpcyBAc3BsaW5ldG9vbCB2ZXJzIGxhIG1cdTAwRUFtZSBpbnN0YW5jZVxyXG4gICAgICAnQHNwbGluZXRvb2wvcnVudGltZSc6IHBhdGgucmVzb2x2ZShfX2Rpcm5hbWUsICdub2RlX21vZHVsZXMvQHNwbGluZXRvb2wvcnVudGltZScpXHJcbiAgICB9LFxyXG4gICAgZGVkdXBlOiBbXHJcbiAgICAgICd0aHJlZScsIFxyXG4gICAgICAnQHNwbGluZXRvb2wvcnVudGltZScsXHJcbiAgICAgICdAc3BsaW5ldG9vbC9yZWFjdC1zcGxpbmUnXHJcbiAgICBdIC8vIERcdTAwRTlkdXBsaXF1ZXIgVGhyZWUuanMgZXQgU3BsaW5lIHNpIGltcG9ydFx1MDBFOXMgcGx1c2lldXJzIGZvaXNcclxuICB9LFxyXG4gIHNlcnZlcjoge1xyXG4gICAgcG9ydDogMzAwMSxcclxuICAgIC8vIFNwb3RpZnkgT0F1dGggZXhpZ2UgaHR0cDovLzEyNy4wLjAuMTpQT1JULy4uLiA7IHNhbnMgXHUwMEU3YSwgVml0ZSBwZXV0IG5cdTIwMTlcdTAwRTljb3V0ZXIgcXVlIHN1ciA6OjEgLyBcdTAwQUIgbG9jYWxob3N0IFx1MDBCQlxyXG4gICAgLy8gZXQgbGUgbmF2aWdhdGV1ciByZWZ1c2UgbGEgY29ubmV4aW9uIHN1ciAxMjcuMC4wLjEgKEVSUl9DT05ORUNUSU9OX1JFRlVTRUQpLlxyXG4gICAgaG9zdDogJzAuMC4wLjAnLFxyXG4gICAgb3BlbjogdHJ1ZSxcclxuICAgIGFsbG93ZWRIb3N0czogW1xyXG4gICAgICAndW5hZHZlbnR1cmluZy1yZWNvZ25pemFibHktZmVsZWNpYS5uZ3Jvay1mcmVlLmRldidcclxuICAgIF0sXHJcbiAgICBwcm94eToge1xyXG4gICAgICAnL2FwaS9nYXJtaW4nOiB7XHJcbiAgICAgICAgdGFyZ2V0OiAnaHR0cDovL2xvY2FsaG9zdDozMDMxJyxcclxuICAgICAgICBjaGFuZ2VPcmlnaW46IHRydWUsXHJcbiAgICAgICAgc2VjdXJlOiBmYWxzZVxyXG4gICAgICB9LFxyXG4gICAgICAvLyBcdTI3MDUgRklYIENPUlMgOiBQcm94eSBwb3VyIFlhaG9vIEZpbmFuY2UgcG91ciBjb250b3VybmVyIGxlcyBlcnJldXJzIENPUlNcclxuICAgICAgJy9hcGkveWFob28tZmluYW5jZSc6IHtcclxuICAgICAgICB0YXJnZXQ6ICdodHRwczovL3F1ZXJ5MS5maW5hbmNlLnlhaG9vLmNvbScsXHJcbiAgICAgICAgY2hhbmdlT3JpZ2luOiB0cnVlLFxyXG4gICAgICAgIHNlY3VyZTogdHJ1ZSxcclxuICAgICAgICByZXdyaXRlOiAocGF0aCkgPT4ge1xyXG4gICAgICAgICAgLy8gUmV0aXJlciAvYXBpL3lhaG9vLWZpbmFuY2UgZHUgZFx1MDBFOWJ1dCBkdSBwYXRoXHJcbiAgICAgICAgICBjb25zdCBuZXdQYXRoID0gcGF0aC5yZXBsYWNlKC9eXFwvYXBpXFwveWFob28tZmluYW5jZS8sICcnKTtcclxuICAgICAgICAgIGNvbnNvbGUubG9nKGBbUHJveHldIFJld3JpdGluZyAke3BhdGh9IHRvICR7bmV3UGF0aH1gKTtcclxuICAgICAgICAgIHJldHVybiBuZXdQYXRoO1xyXG4gICAgICAgIH0sXHJcbiAgICAgICAgY29uZmlndXJlOiAocHJveHksIF9vcHRpb25zKSA9PiB7XHJcbiAgICAgICAgICBwcm94eS5vbignZXJyb3InLCAoZXJyLCBfcmVxLCBfcmVzKSA9PiB7XHJcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ1tQcm94eV0gWWFob28gRmluYW5jZSBwcm94eSBlcnJvcicsIGVycik7XHJcbiAgICAgICAgICB9KTtcclxuICAgICAgICAgIHByb3h5Lm9uKCdwcm94eVJlcScsIChwcm94eVJlcSwgcmVxLCBfcmVzKSA9PiB7XHJcbiAgICAgICAgICAgIC8vIEFqb3V0ZXIgbGVzIGhlYWRlcnMgblx1MDBFOWNlc3NhaXJlc1xyXG4gICAgICAgICAgICBwcm94eVJlcS5zZXRIZWFkZXIoJ1VzZXItQWdlbnQnLCAnTW96aWxsYS81LjAgKFdpbmRvd3MgTlQgMTAuMDsgV2luNjQ7IHg2NCkgQXBwbGVXZWJLaXQvNTM3LjM2Jyk7XHJcbiAgICAgICAgICAgIHByb3h5UmVxLnNldEhlYWRlcignQWNjZXB0JywgJ2FwcGxpY2F0aW9uL2pzb24nKTtcclxuICAgICAgICAgICAgY29uc29sZS5sb2coYFtQcm94eV0gUHJveHlpbmcgcmVxdWVzdCB0bzogJHtwcm94eVJlcS5wYXRofWApO1xyXG4gICAgICAgICAgfSk7XHJcbiAgICAgICAgICBwcm94eS5vbigncHJveHlSZXMnLCAocHJveHlSZXMsIHJlcSwgcmVzKSA9PiB7XHJcbiAgICAgICAgICAgIGNvbnNvbGUubG9nKGBbUHJveHldIFJlc3BvbnNlIHN0YXR1czogJHtwcm94eVJlcy5zdGF0dXNDb2RlfSBmb3IgJHtyZXEudXJsfWApO1xyXG4gICAgICAgICAgfSk7XHJcbiAgICAgICAgfVxyXG4gICAgICB9LFxyXG4gICAgICAvLyBQcm94eSBCb29rRmluZGVyIC8gWi1MaWJyYXJ5IEFQSSAoYmFja2VuZCBGYXN0QVBJIHN1ciA4MDAwKVxyXG4gICAgICAnL2FwaS96bGliJzoge1xyXG4gICAgICAgIHRhcmdldDogJ2h0dHA6Ly9sb2NhbGhvc3Q6ODAwMCcsXHJcbiAgICAgICAgY2hhbmdlT3JpZ2luOiB0cnVlLFxyXG4gICAgICAgIHJld3JpdGU6IChwYXRoKSA9PiBwYXRoLnJlcGxhY2UoL15cXC9hcGlcXC96bGliLywgJycpXHJcbiAgICAgIH0sXHJcbiAgICAgICcvYXBpL2FwcC1sb2NrJzoge1xyXG4gICAgICAgIHRhcmdldDogJ2h0dHA6Ly9sb2NhbGhvc3Q6ODAwMCcsXHJcbiAgICAgICAgY2hhbmdlT3JpZ2luOiB0cnVlLFxyXG4gICAgICAgIHJld3JpdGU6IChwYXRoKSA9PiBwYXRoLnJlcGxhY2UoL15cXC9hcGlcXC9hcHAtbG9jay8sICcvYXBwLWxvY2snKVxyXG4gICAgICB9LFxyXG4gICAgICAvLyBHaXRIdWIgT0F1dGggKyBHcmFwaFFMIChGYXN0QVBJIHpsaWJfc2VydmVyIFx1MjAxNCBtXHUwMEVBbWUgcG9ydCA4MDAwKVxyXG4gICAgICAnL2FwaS9naXRodWInOiB7XHJcbiAgICAgICAgdGFyZ2V0OiAnaHR0cDovL2xvY2FsaG9zdDo4MDAwJyxcclxuICAgICAgICBjaGFuZ2VPcmlnaW46IHRydWVcclxuICAgICAgfVxyXG4gICAgfVxyXG4gIH0sXHJcbiAgLy8gUydhc3N1cmVyIHF1ZSBsZSBTZXJ2aWNlIFdvcmtlciBlc3Qgc2VydmkgY29ycmVjdGVtZW50XHJcbiAgcHVibGljRGlyOiAncHVibGljJyxcclxuICBvcHRpbWl6ZURlcHM6IHtcclxuICAgIGluY2x1ZGU6IFtcclxuICAgICAgJ3JlYWN0JyxcclxuICAgICAgJ3JlYWN0LWRvbScsXHJcbiAgICAgICdyZWFjdC9qc3gtcnVudGltZScsXHJcbiAgICAgICdwcm9wLXR5cGVzJyxcclxuICAgICAgJ2x1Y2lkZS1yZWFjdCcsXHJcbiAgICAgICdyZWNoYXJ0cycsXHJcbiAgICAgICdyZWFjdC13aW5kb3cnLFxyXG4gICAgICAncGFrbycsXHJcbiAgICAgICdmcmFtZXItbW90aW9uJyxcclxuICAgICAgJ0BoZWxsby1wYW5nZWEvZG5kJyxcclxuICAgICAgJ3RocmVlJyxcclxuICAgICAgJ3RocmVlL2V4YW1wbGVzL2pzbS9jb250cm9scy9PcmJpdENvbnRyb2xzLmpzJyxcclxuICAgICAgJ3RocmVlL2V4YW1wbGVzL2pzbS9lbnZpcm9ubWVudHMvUm9vbUVudmlyb25tZW50LmpzJyxcclxuICAgICAgJ3RocmVlL2V4YW1wbGVzL2pzbS91dGlscy9CdWZmZXJHZW9tZXRyeVV0aWxzLmpzJyxcclxuICAgICAgJ0ByZWFjdC10aHJlZS9maWJlcicsXHJcbiAgICAgICdAcmVhY3QtdGhyZWUvZHJlaScsXHJcbiAgICAgICdAc3BsaW5ldG9vbC9yZWFjdC1zcGxpbmUnLFxyXG4gICAgICAnQHNwbGluZXRvb2wvcnVudGltZSdcclxuICAgIF0sXHJcbiAgICAvLyBcdTI3MDUgQ09SUkVDVElPTiA6IEZvcmNlciBsYSByZS1vcHRpbWlzYXRpb24gc2V1bGVtZW50IHNpIG5cdTAwRTljZXNzYWlyZVxyXG4gICAgLy8gUmV0aXJlciAnZm9yY2U6IHRydWUnIGFwclx1MDBFOHMgbGUgcHJlbWllciBidWlsZCByXHUwMEU5dXNzaSBwb3VyIGFtXHUwMEU5bGlvcmVyIGxlcyBwZXJmb3JtYW5jZXNcclxuICAgIC8vIGZvcmNlOiB0cnVlLCAvLyBEXHUwMEU5Y29tbWVudGVyIHNldWxlbWVudCBzaSBsZXMgd2FybmluZ3MgcGVyc2lzdGVudCBhcHJcdTAwRThzIG5ldHRveWFnZSBkdSBjYWNoZVxyXG4gICAgZXNidWlsZE9wdGlvbnM6IHtcclxuICAgICAgLy8gRm9yY2VyIGxhIHJcdTAwRTlzb2x1dGlvbiBkZSBUaHJlZS5qcyB2ZXJzIHVuZSBzZXVsZSBpbnN0YW5jZVxyXG4gICAgICByZXNvbHZlRXh0ZW5zaW9uczogWycuanMnLCAnLmpzeCcsICcudHMnLCAnLnRzeCddLFxyXG4gICAgICAvLyBcdTI3MDUgQ09SUkVDVElPTiA6IEZvcmNlciB0b3V0ZXMgbGVzIGRcdTAwRTlwZW5kYW5jZXMgXHUwMEUwIHV0aWxpc2VyIGxhIG1cdTAwRUFtZSB2ZXJzaW9uIGRlIFRocmVlLmpzXHJcbiAgICAgIHBsdWdpbnM6IFtdXHJcbiAgICB9XHJcbiAgfSxcclxuICBidWlsZDoge1xyXG4gICAgLy8gXHUyNzA1IENPUlJFQ1RJT04gOiBGb3JjZXIgbGEgZFx1MDBFOWR1cGxpY2F0aW9uIGxvcnMgZHUgYnVpbGQgKyBDSlMgaW50ZXJvcCBwb3VyIFJlYWN0XHJcbiAgICBjb21tb25qc09wdGlvbnM6IHtcclxuICAgICAgaW5jbHVkZTogWy9ub2RlX21vZHVsZXMvXSxcclxuICAgICAgdHJhbnNmb3JtTWl4ZWRFc01vZHVsZXM6IHRydWUsXHJcbiAgICAgIGRlZmF1bHRJc01vZHVsZUV4cG9ydHM6ICdhdXRvJ1xyXG4gICAgfSxcclxuICAgIHJvbGx1cE9wdGlvbnM6IHtcclxuICAgICAgb3V0cHV0OiB7XHJcbiAgICAgICAgLy8gXHUyNzA1IENPUlJFQ1RJT04gOiBHcm91cGVyIFRocmVlLmpzIGRhbnMgdW4gY2h1bmsgc1x1MDBFOXBhclx1MDBFOSBwb3VyIFx1MDBFOXZpdGVyIGR1cGxpY2F0aW9uXHJcbiAgICAgICAgbWFudWFsQ2h1bmtzOiB7XHJcbiAgICAgICAgICAndGhyZWUnOiBbJ3RocmVlJ10sXHJcbiAgICAgICAgICAnc3BsaW5lJzogWydAc3BsaW5ldG9vbC9yZWFjdC1zcGxpbmUnLCAnQHNwbGluZXRvb2wvcnVudGltZSddXHJcbiAgICAgICAgfVxyXG4gICAgICB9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WSxDQUFDLFVBQVUsS0FBSyxTQUFTO0FBRTVDLHFCQUFTLFVBQVUsY0FBYyw4REFBOEQ7QUFDL0YscUJBQVMsVUFBVSxVQUFVLGtCQUFrQjtBQUMvQyxvQkFBUSxJQUFJLGdDQUFnQyxTQUFTLElBQUksRUFBRTtBQUFBLFVBQzdELENBQUM7QUFDRCxnQkFBTSxHQUFHLFlBQVksQ0FBQyxVQUFVLEtBQUssUUFBUTtBQUMzQyxvQkFBUSxJQUFJLDRCQUE0QixTQUFTLFVBQVUsUUFBUSxJQUFJLEdBQUcsRUFBRTtBQUFBLFVBQzlFLENBQUM7QUFBQSxRQUNIO0FBQUEsTUFDRjtBQUFBO0FBQUEsTUFFQSxhQUFhO0FBQUEsUUFDWCxRQUFRO0FBQUEsUUFDUixjQUFjO0FBQUEsUUFDZCxTQUFTLENBQUNBLFVBQVNBLE1BQUssUUFBUSxnQkFBZ0IsRUFBRTtBQUFBLE1BQ3BEO0FBQUEsTUFDQSxpQkFBaUI7QUFBQSxRQUNmLFFBQVE7QUFBQSxRQUNSLGNBQWM7QUFBQSxRQUNkLFNBQVMsQ0FBQ0EsVUFBU0EsTUFBSyxRQUFRLG9CQUFvQixXQUFXO0FBQUEsTUFDakU7QUFBQTtBQUFBLE1BRUEsZUFBZTtBQUFBLFFBQ2IsUUFBUTtBQUFBLFFBQ1IsY0FBYztBQUFBLE1BQ2hCO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFBQTtBQUFBLEVBRUEsV0FBVztBQUFBLEVBQ1gsY0FBYztBQUFBLElBQ1osU0FBUztBQUFBLE1BQ1A7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLElBQ0Y7QUFBQTtBQUFBO0FBQUE7QUFBQSxJQUlBLGdCQUFnQjtBQUFBO0FBQUEsTUFFZCxtQkFBbUIsQ0FBQyxPQUFPLFFBQVEsT0FBTyxNQUFNO0FBQUE7QUFBQSxNQUVoRCxTQUFTLENBQUM7QUFBQSxJQUNaO0FBQUEsRUFDRjtBQUFBLEVBQ0EsT0FBTztBQUFBO0FBQUEsSUFFTCxpQkFBaUI7QUFBQSxNQUNmLFNBQVMsQ0FBQyxjQUFjO0FBQUEsTUFDeEIseUJBQXlCO0FBQUEsTUFDekIsd0JBQXdCO0FBQUEsSUFDMUI7QUFBQSxJQUNBLGVBQWU7QUFBQSxNQUNiLFFBQVE7QUFBQTtBQUFBLFFBRU4sY0FBYztBQUFBLFVBQ1osU0FBUyxDQUFDLE9BQU87QUFBQSxVQUNqQixVQUFVLENBQUMsNEJBQTRCLHFCQUFxQjtBQUFBLFFBQzlEO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBQ0YsQ0FBQzsiLAogICJuYW1lcyI6IFsicGF0aCJdCn0K
