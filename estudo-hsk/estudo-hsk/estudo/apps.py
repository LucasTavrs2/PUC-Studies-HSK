from django.apps import AppConfig


class EstudoConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "estudo"
    verbose_name = "Estudo HSK"

    def ready(self):
        from . import signals  # noqa: F401  (liga o contador de senhas erradas)
