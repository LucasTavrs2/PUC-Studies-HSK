"""Ligação com a personagem (mandarim ou inglês). Só para contas com "conversa" marcado no /admin."""

import base64
import binascii
import json

from django.contrib.auth.decorators import login_required
from django.db import transaction
from django.db.models import F
from django.http import Http404, HttpResponse, JsonResponse
from django.shortcuts import render
from django.urls import reverse
from django.utils import timezone
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_POST

from . import ia, voz
from .models import NIVEIS_INGLES, NIVEIS_MANDARIM, UsoConversa, perfil_de

MAX_TEXTO = 600
MAX_HIST = 24
DIAS = ["segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado", "domingo"]


def _liberado(request):
    return request.user.is_authenticated and perfil_de(request.user).conversa


def _json(request, limite=60_000):
    if len(request.body) > limite:
        raise ValueError("envio grande demais")
    return json.loads(request.body or b"{}")


def _uso_hoje(user):
    u = UsoConversa.objects.filter(user=user, dia=timezone.localdate()).first()
    return u.falas if u else 0


def _memoria_lista(perfil):
    return [l for l in (perfil.memoria or "").splitlines() if l.strip()]


@login_required
@ensure_csrf_cookie
def conversa(request):
    perfil = perfil_de(request.user)
    if not perfil.conversa:
        raise Http404("Página não encontrada")
    config = {
        "nome": request.user.first_name or request.user.get_username(),
        "api": {
            "turno": reverse("conversa_turno"),
            "voz": reverse("conversa_voz"),
            "perfil": reverse("conversa_perfil"),
            "fim": reverse("conversa_fim"),
            "memoria": reverse("conversa_memoria"),
        },
        "nivel_mandarim": perfil.nivel_mandarim,
        "nivel_ingles": perfil.nivel_ingles,
        "niveis_mandarim": NIVEIS_MANDARIM,
        "niveis_ingles": NIVEIS_INGLES,
        "sobre_mim": perfil.sobre_mim,
        "memoria": _memoria_lista(perfil),
        "uso": _uso_hoje(request.user),
        "limite": ia.limite_dia(),
        "falso": ia.falso(),
        "voz": voz.configurada(),
        "personagens": {pid: {"min": p["min"]} for pid, p in ia.PERSONAGENS.items()},
        "voltar": reverse("estudar"),
    }
    return render(request, "estudo/conversa.html", {"config": config})


@require_POST
def api_turno(request):
    if not _liberado(request):
        return JsonResponse({"erro": "sem acesso à conversa"}, status=403)
    try:
        d = _json(request, limite=600_000)
        pid = d.get("personagem") or ia.PADRAO.get(d.get("lang"), "")
        kind = d.get("kind") or "user"
        texto = str(d.get("texto") or "").strip()[:MAX_TEXTO]
        tema = str(d.get("tema") or "livre")
        hist = []
        for it in (d.get("historico") or [])[-MAX_HIST:]:
            r, t, k = it.get("r"), str(it.get("t") or "").strip()[:MAX_TEXTO], it.get("k") or "user"
            if r in ("eu", "ela") and t and k in ("user", "nao_entendi", "como_diz"):
                hist.append({"r": r, "t": t, "k": k})
        imagem = _imagem(d.get("imagem"))
    except (ValueError, AttributeError, TypeError):
        return JsonResponse({"erro": "pedido inválido"}, status=400)
    if pid not in ia.PERSONAGENS or kind not in ("inicio", "user", "nao_entendi", "como_diz"):
        return JsonResponse({"erro": "pedido inválido"}, status=400)
    if kind in ("user", "como_diz") and not texto:
        return JsonResponse({"erro": "não ouvi nada"}, status=400)
    lang = ia.PERSONAGENS[pid]["lang"]
    perfil = perfil_de(request.user)
    nivel = perfil.nivel_mandarim if lang == "zh" else perfil.nivel_ingles
    if not ia.nivel_ok(pid, nivel):
        return JsonResponse({"erro": "Essa personagem é liberada em níveis mais altos."}, status=403)

    # limite diário de falas (protege os créditos da API)
    hoje, limite = timezone.localdate(), ia.limite_dia()
    with transaction.atomic():
        uso, _ = UsoConversa.objects.select_for_update().get_or_create(user=request.user, dia=hoje)
        if uso.falas >= limite:
            return JsonResponse({"erro": f"Você chegou ao limite de {limite} falas por hoje. Amanhã tem mais!"}, status=429)
        UsoConversa.objects.filter(pk=uso.pk).update(falas=F("falas") + 1)

    agora = timezone.localtime()
    quando = f"{DIAS[agora.weekday()]}, {agora:%d/%m/%Y %H:%M}"
    aluno = request.user.first_name or request.user.get_username()

    if ia.falso():
        r = ia.resposta_falsa(lang, kind, texto, len([h for h in hist if h["r"] == "ela"]), viu=bool(imagem))
        if ia.PERSONAGENS[pid]["min"]:
            r["giria"] = "666 = mandou bem" if lang == "zh" else "innit = né?"
    else:
        try:
            r = ia.chamar(
                ia.system_fala(pid, nivel, aluno, quando, tema, perfil.sobre_mim, perfil.memoria,
                               com_camera=bool(d.get("camera"))),
                ia.montar_mensagens(hist, kind, texto, lang, imagem),
                ia.SCHEMA_FALA,
            )
        except ia.IARecusa:
            # a IA se recusou: a personagem desconversa em vez de travar a ligação
            r = ia.fala_recusa(lang)
        except ia.IAErro as e:
            UsoConversa.objects.filter(user=request.user, dia=hoje).update(falas=F("falas") - 1)
            return JsonResponse({"erro": e.msg}, status=e.status)

    def s(k, n=800):
        return str(r.get(k) or "").strip()[:n]

    fatos = [str(f).strip()[:200] for f in (r.get("fatos") or []) if str(f).strip()][:5]
    if not s("fala"):
        return JsonResponse({"erro": "A personagem ficou sem palavras. Tente de novo."}, status=502)
    return JsonResponse({
        "fala": s("fala"), "pinyin": s("pinyin") if lang == "zh" else "", "traducao": s("traducao"),
        "correcao": s("correcao", 400), "natural": s("natural", 400), "giria": s("giria", 400), "fatos": fatos,
        "fora": bool(r.get("fora")),
        "uso": _uso_hoje(request.user), "limite": limite,
    })


def _imagem(valor):
    """Foto da câmera frontal: só JPEG em base64, até ~400 KB. Não é salva em lugar nenhum."""
    if not valor:
        return None
    prefixo = "data:image/jpeg;base64,"
    if not isinstance(valor, str) or not valor.startswith(prefixo) or len(valor) > 560_000:
        raise ValueError("imagem inválida")
    dados = valor[len(prefixo):]
    try:
        bruto = base64.b64decode(dados, validate=True)
    except (binascii.Error, ValueError):
        raise ValueError("imagem inválida")
    if not bruto.startswith(b"\xff\xd8"):
        raise ValueError("imagem inválida")
    return dados


@require_POST
def api_perfil(request):
    if not _liberado(request):
        return JsonResponse({"erro": "sem acesso à conversa"}, status=403)
    try:
        d = _json(request)
    except ValueError:
        return JsonResponse({"erro": "pedido inválido"}, status=400)
    perfil = perfil_de(request.user)
    if d.get("nivel_mandarim") in dict(NIVEIS_MANDARIM):
        perfil.nivel_mandarim = d["nivel_mandarim"]
    if d.get("nivel_ingles") in dict(NIVEIS_INGLES):
        perfil.nivel_ingles = d["nivel_ingles"]
    if "sobre_mim" in d:
        perfil.sobre_mim = str(d.get("sobre_mim") or "").strip()[:1500]
    perfil.save(update_fields=["nivel_mandarim", "nivel_ingles", "sobre_mim"])
    return JsonResponse({"ok": True})


@require_POST
def api_fim(request):
    """Fim da ligação: junta o que a personagem aprendeu sobre a pessoa na memória."""
    if not _liberado(request):
        return JsonResponse({"erro": "sem acesso à conversa"}, status=403)
    try:
        fatos = [str(f).strip()[:200] for f in (_json(request).get("fatos") or []) if str(f).strip()][:40]
    except (ValueError, AttributeError, TypeError):
        return JsonResponse({"erro": "pedido inválido"}, status=400)
    perfil = perfil_de(request.user)
    if fatos:
        perfil.memoria = ia.juntar_memoria(perfil.memoria, fatos)
        perfil.save(update_fields=["memoria"])
    return JsonResponse({"memoria": _memoria_lista(perfil)})


@require_POST
def api_memoria(request):
    """Apaga uma lembrança (índice) ou todas."""
    if not _liberado(request):
        return JsonResponse({"erro": "sem acesso à conversa"}, status=403)
    try:
        d = _json(request)
    except ValueError:
        return JsonResponse({"erro": "pedido inválido"}, status=400)
    perfil = perfil_de(request.user)
    linhas = _memoria_lista(perfil)
    i = d.get("apagar")
    if i == "tudo":
        linhas = []
    elif isinstance(i, int) and 0 <= i < len(linhas):
        linhas.pop(i)
    perfil.memoria = "\n".join(linhas)
    perfil.save(update_fields=["memoria"])
    return JsonResponse({"memoria": linhas})


@require_POST
def api_voz(request):
    """Áudio (MP3) de uma fala da personagem, com a voz neural dela."""
    if not _liberado(request):
        return JsonResponse({"erro": "sem acesso à conversa"}, status=403)
    try:
        d = _json(request)
        pid = d.get("personagem")
        texto = str(d.get("texto") or "").strip()[:MAX_TEXTO]
        devagar = bool(d.get("devagar"))
    except (ValueError, AttributeError, TypeError):
        return JsonResponse({"erro": "pedido inválido"}, status=400)
    if pid not in voz.VOZES or not texto:
        return JsonResponse({"erro": "pedido inválido"}, status=400)
    if not voz.configurada():
        return JsonResponse({"erro": "voz neural não configurada"}, status=503)
    perfil = perfil_de(request.user)
    nivel = perfil.nivel_mandarim if ia.PERSONAGENS[pid]["lang"] == "zh" else perfil.nivel_ingles
    if not ia.nivel_ok(pid, nivel):
        return JsonResponse({"erro": "Essa personagem é liberada em níveis mais altos."}, status=403)

    hoje, limite, n = timezone.localdate(), voz.limite_dia(), len(texto)
    with transaction.atomic():
        uso, _ = UsoConversa.objects.select_for_update().get_or_create(user=request.user, dia=hoje)
        if uso.voz_caracteres + n > limite:
            return JsonResponse({"erro": "limite de voz do dia"}, status=429)
        UsoConversa.objects.filter(pk=uso.pk).update(voz_caracteres=F("voz_caracteres") + n)
    try:
        audio = voz.sintetizar(pid, texto, nivel, devagar)
    except ia.IAErro as e:
        UsoConversa.objects.filter(user=request.user, dia=hoje).update(voz_caracteres=F("voz_caracteres") - n)
        return JsonResponse({"erro": e.msg}, status=e.status)
    resp = HttpResponse(audio, content_type="audio/mpeg")
    resp["Cache-Control"] = "private, max-age=3600"
    return resp
