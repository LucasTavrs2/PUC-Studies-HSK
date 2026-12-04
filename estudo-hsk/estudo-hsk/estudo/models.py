from django.conf import settings
from django.db import models

from .niveis import ESCOLHAS


class Perfil(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="perfil", verbose_name="usuário"
    )
    nivel = models.CharField("turma", max_length=1, choices=ESCOLHAS, default="2")
    criado = models.DateTimeField("criado em", auto_now_add=True)

    class Meta:
        verbose_name = "perfil"
        verbose_name_plural = "perfis"

    def __str__(self):
        return f"{self.user.get_username()} ({self.get_nivel_display()})"


class Progresso(models.Model):
    """Tudo o que a pessoa fez num nível: cartões, exercícios, plano e data da prova."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="progressos", verbose_name="usuário"
    )
    nivel = models.CharField("nível", max_length=1, choices=ESCOLHAS)
    dados = models.JSONField("dados", default=dict, blank=True)
    atualizado = models.DateTimeField("atualizado em", auto_now=True)

    class Meta:
        verbose_name = "progresso"
        verbose_name_plural = "progressos"
        constraints = [models.UniqueConstraint(fields=["user", "nivel"], name="progresso_unico_por_nivel")]

    def __str__(self):
        return f"{self.user.get_username()} · {self.get_nivel_display()}"

    def resumo(self):
        d = self.dados or {}
        cartoes = d.get("cards") or {}
        sabe = sum(1 for c in cartoes.values() if isinstance(c, dict) and (c.get("b") or 0) >= 3)
        vistas, feitos = len(cartoes), len(d.get("ex") or {})

        def s(n):
            return "" if n == 1 else "s"

        return (
            f"{vistas} palavra{s(vistas)} vista{s(vistas)}, {sabe} dominada{s(sabe)}, "
            f"{feitos} exercício{s(feitos)} feito{s(feitos)}"
        )

    resumo.short_description = "resumo"


class BloqueioLogin(models.Model):
    """Senhas erradas seguidas por usuário. Para liberar alguém antes da hora, apague a linha no /admin."""

    usuario = models.CharField("usuário", max_length=150, unique=True)
    falhas = models.PositiveSmallIntegerField("senhas erradas seguidas", default=0)
    ultima_falha = models.DateTimeField("última senha errada", null=True, blank=True)
    bloqueado_ate = models.DateTimeField("bloqueado até", null=True, blank=True)

    class Meta:
        verbose_name = "bloqueio de login"
        verbose_name_plural = "bloqueios de login"

    def __str__(self):
        return self.usuario


def perfil_de(user):
    perfil, _ = Perfil.objects.get_or_create(user=user)
    return perfil
