# Demo-voix : page statique, aucun service applicatif.
#
# Il n'y a ni API, ni base de donnees, ni cle d'API a fournir : l'index de
# recuperation voyage avec la page. C'est deliberé — la demonstration doit tenir
# devant un jury sans dependre du reseau de la salle.
FROM nginx:1.27-alpine

COPY index.html /usr/share/nginx/html/
COPY demo-voix.js /usr/share/nginx/html/
COPY index-corpus.json /usr/share/nginx/html/

# Le pack audio du corpus, quand il existera. Le repertoire peut etre vide :
# la page annonce alors « 0 enregistres » au lieu de casser.
COPY corpus-audio/ /usr/share/nginx/html/corpus/audio/

RUN printf '%s\n' \
  'server {' \
  '  listen 80;' \
  '  root /usr/share/nginx/html;' \
  '  add_header X-Content-Type-Options nosniff;' \
  '  add_header X-Frame-Options DENY;' \
  '  location / { try_files $uri $uri/ =404; }' \
  '  location ~* \.(opus|mp3|wav)$ { add_header Cache-Control "public, max-age=604800"; }' \
  '}' > /etc/nginx/conf.d/default.conf

EXPOSE 80
