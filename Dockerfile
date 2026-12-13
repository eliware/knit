FROM ghcr.io/eliware/centos10-node26:latest

WORKDIR /home/node/knit
ENV NODE_ENV=production \
    PORT=1100

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY schema.sql ./schema.sql
COPY commands ./commands
COPY events ./events
COPY locales ./locales
COPY public ./public
COPY src ./src
COPY webpack.config.mjs ./webpack.config.mjs
RUN npm run build
COPY dist ./dist
COPY bin ./bin
COPY assets ./assets

EXPOSE 1100
CMD ["node", "bin/knit.mjs"]
