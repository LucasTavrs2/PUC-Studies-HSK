from django.contrib.auth.signals import user_logged_in, user_login_failed
from django.dispatch import receiver

from .bloqueio import limpar, registrar_falha


@receiver(user_login_failed)
def senha_errada(sender, credentials, request=None, **kwargs):
    registrar_falha(credentials.get("username"))


@receiver(user_logged_in)
def entrou(sender, request, user, **kwargs):
    limpar(user.get_username())
