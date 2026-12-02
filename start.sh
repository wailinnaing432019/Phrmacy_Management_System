#!/usr/bin/env bash
set -e

php artisan config:clear
php artisan route:clear
php artisan view:clear
 
php artisan migrate --force
# php artisan migrate:fresh --step --force 
php artisan db:seed --force

php artisan storage:link || true
php artisan config:cache
php artisan route:cache

php artisan serve --host=0.0.0.0 --port=${PORT:-10000}