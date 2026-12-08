FROM php:8.3-cli-alpine
RUN apk add --no-cache $PHPIZE_DEPS postgresql-dev icu-dev libzip-dev oniguruma-dev libxml2-dev \
    && docker-php-ext-install pdo_pgsql mbstring bcmath intl opcache xml \
    && apk del $PHPIZE_DEPS
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
WORKDIR /var/www/html
COPY composer.json ./
RUN composer install --no-dev --prefer-dist --no-interaction --no-scripts --optimize-autoloader
COPY . .
RUN mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && chmod -R 775 storage bootstrap/cache \
    && composer dump-autoload --no-dev --optimize
ENV PORT=10000
EXPOSE 10000
CMD ["sh", "-c", "php artisan migrate --force && php artisan serve --host=0.0.0.0 --port=\${PORT:-10000}"]
