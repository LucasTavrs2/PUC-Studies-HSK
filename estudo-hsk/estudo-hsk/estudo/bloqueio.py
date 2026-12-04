"""Limite de tentativas de login: 10 senhas erradas seguidas bloqueiam o usuário por 15 minutos."""
import math
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone

from .models import BloqueioLogin

MAX_FALHAS = 10
JANELA = timedelta(minutes=15)


def _chave(nome):
    return (nome or "").strip().lower()[:150]


def minutos_restantes(nome):
    """0 se pode tentar; senão, quantos minutos faltam para liberar."""
    chave = _chave(nome)
    if not chave:
        return 0
    b = BloqueioLogin.objects.filter(usuario=chave).first()
    agora = timezone.now()
    if b and b.bloqueado_ate and b.bloqueado_ate > agora:
        return max(1, math.ceil((b.bloqueado_ate - agora).total_seconds() / 60))
    return 0


def registrar_falha(nome):
    chave = _chave(nome)
    # só conta para contas que existem (evita encher o banco com nomes inventados)
    if not chave or not get_user_model()._default_manager.filter(username__iexact=chave).exists():
        return
    agora = timezone.now()
    with transaction.atomic():
        b, _ = BloqueioLogin.objects.select_for_update().get_or_create(usuario=chave)
        if b.bloqueado_ate and b.bloqueado_ate > agora:
            return
        if b.ultima_falha and agora - b.ultima_falha > JANELA:
            b.falhas = 0
        b.falhas += 1
        b.ultima_falha = agora
        if b.falhas >= MAX_FALHAS:
            b.bloqueado_ate = agora + JANELA
            b.falhas = 0
        b.save()


def limpar(nome):
    BloqueioLogin.objects.filter(usuario=_chave(nome)).delete()
