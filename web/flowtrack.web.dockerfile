FROM node:20-alpine AS build

WORKDIR /app

RUN apk add --no-cache git

COPY web/package*.json ./
RUN npm ci

COPY web/ ./
RUN npm run build:prod

FROM nginx:1.27-alpine

COPY web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/flowtrack-frontend/browser /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
