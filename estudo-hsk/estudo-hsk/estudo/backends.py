from django.contrib.auth import get_user_model
from django.contrib.auth.backends import ModelBackend
from django.core.exceptions import PermissionDenied

from .bloqueio import minutos_restantes


class UsuarioSemCaixa(ModelBackend):
    """Aceita 'Maria', 'maria' ou 'MARIA' para a mesma conta (celular costuma pôr maiúscula)."""

    def authenticate(self, request, username=None, password=None, **kwargs):
        User = get_user_model()
        if username is None:
            username = kwargs.get(User.USERNAME_FIELD)
        if username is None or password is None:
            return None
        username = username.strip()
        if minutos_restantes(username):
            raise PermissionDenied  # o Django recusa o login sem nem conferir a senha
        try:
            user = User._default_manager.get(**{f"{User.USERNAME_FIELD}__iexact": username})
        except User.DoesNotExist:
            User().set_password(password)  # mesmo tempo de resposta com ou sem usuário
            return None
        except User.MultipleObjectsReturned:
            user = User._default_manager.filter(**{User.USERNAME_FIELD: username}).first()
            if user is None:
                return None
        if user.check_password(password) and self.user_can_authenticate(user):
            return user
        return None
