# TOKAM Voix : site statique (pnpm --filter @tokam/demo-voix build -> dist/).
# Ni API, ni base, ni secret : l'index, les voix et les modeles voyagent avec la page.
FROM nginx:1.27-alpine
COPY dist/ /usr/share/nginx/html/
RUN rm -f /usr/share/nginx/html/vercel.json /usr/share/nginx/html/.vercelignore && \
  printf '%s\n' \
  'types { application/wasm wasm; audio/ogg opus; }' \
  'server {' \
  '  listen 80;' \
  '  root /usr/share/nginx/html;' \
  '  add_header X-Content-Type-Options nosniff;' \
  '  add_header Cross-Origin-Opener-Policy same-origin;' \
  '  add_header Cross-Origin-Embedder-Policy credentialless;' \
  '  location / { try_files $uri $uri/ =404; }' \
  '  location /vendor/ { add_header Cache-Control "public, max-age=31536000, immutable"; add_header Cross-Origin-Opener-Policy same-origin; add_header Cross-Origin-Embedder-Policy credentialless; }' \
  '  location = /sw.js { add_header Cache-Control "no-cache"; }' \
  '}' > /etc/nginx/conf.d/default.conf
EXPOSE 80
