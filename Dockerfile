FROM php:8.4-fpm-alpine AS php-base
WORKDIR /var/www/html
RUN apk add --no-cache libpq libzip icu-libs \
    && apk add --no-cache --virtual .build-deps $PHPIZE_DEPS postgresql-dev libzip-dev icu-dev \
    && docker-php-ext-install -j"$(nproc)" pdo_pgsql zip intl opcache \
    && apk del .build-deps

FROM node:24-alpine AS node
FROM php-base AS development
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s /usr/local/lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
    && apk add --no-cache libstdc++ git unzip
COPY . .
RUN composer install --no-interaction --prefer-dist \
    && npm ci

FROM development AS build
RUN npm run build \
    && composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader \
    && rm -rf node_modules

FROM php-base AS production-app
RUN mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" \
    && printf "expose_php=Off\nupload_max_filesize=12M\npost_max_size=12M\nopcache.validate_timestamps=0\n" > "$PHP_INI_DIR/conf.d/zz-app.ini"
# The code stays owned by root, so the application cannot rewrite itself; only storage and the caches are writable.
COPY --from=build /var/www/html /var/www/html
RUN mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && chown -R www-data:www-data storage bootstrap/cache
USER www-data
# Caches are built at start-up, when the private environment values are available.
CMD ["sh", "-c", "php artisan optimize && exec php-fpm"]

FROM nginx:stable-alpine AS production-web
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /var/www/html/public /var/www/html/public
