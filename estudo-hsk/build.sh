#!/usr/bin/env bash
# O Render roda isto a cada deploy.
set -o errexit

pip install -r requirements.txt
python manage.py collectstatic --no-input
python manage.py migrate

# Cria a conta de administrador na primeira vez (se as variáveis estiverem definidas no Render).
if [[ -n "$DJANGO_SUPERUSER_USERNAME" && -n "$DJANGO_SUPERUSER_PASSWORD" ]]; then
  python manage.py createsuperuser --no-input --email "${DJANGO_SUPERUSER_EMAIL:-admin@example.com}" 2>/dev/null \
    && echo "Administrador criado." \
    || echo "Administrador já existe."
fi
