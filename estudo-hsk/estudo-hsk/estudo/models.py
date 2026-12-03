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
        return f"{len(cartoes)} palavras vistas, {sabe} dominadas, {len(d.get('ex') or {})} exercícios feitos"

    resumo.short_description = "resumo"


def perfil_de(user):
    perfil, _ = Perfil.objects.get_or_create(user=user)
    return perfil
