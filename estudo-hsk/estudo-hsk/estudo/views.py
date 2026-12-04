import json

from django.contrib import messages
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from django.contrib.auth.views import LoginView
from django.db import transaction
from django.http import Http404, JsonResponse
from django.shortcuts import redirect, render
from django.templatetags.static import static
from django.urls import reverse
from django.views.decorators.http import require_http_methods

from .bloqueio import limpar as limpar_bloqueio
from .forms import CadastroForm, ContaForm, EntrarForm, ExcluirContaForm
from .models import Perfil, Progresso, perfil_de
from .niveis import NIVEIS, nivel as get_nivel, prontos
from .progresso import DadosInvalidos, juntar, limpar

MAX_CORPO = 1_000_000  # 1 MB por envio é muito mais do que o progresso ocupa


def inicio(request):
    if request.user.is_authenticated:
        return redirect("estudar")
    return render(request, "estudo/inicio.html", {"niveis": NIVEIS})


def cadastro(request):
    if request.user.is_authenticated:
        return redirect("estudar")
    if request.method == "POST":
        # Clique duplo (comum quando o site está acordando): a 1ª tentativa já criou a conta.
        # Se usuário e senha batem com uma conta que existe, só entra.
        nome, senha = request.POST.get("username", "").strip(), request.POST.get("password1", "")
        if nome and senha:
            existente = authenticate(request, username=nome, password=senha)
            if existente is not None:
                login(request, existente)
                return redirect("estudar")
        form = CadastroForm(request.POST)
        if form.is_valid():
            with transaction.atomic():
                user = form.save()
                Perfil.objects.create(user=user, nivel=form.cleaned_data["nivel"])
            login(request, user, backend="estudo.backends.UsuarioSemCaixa")
            return redirect("estudar")
    else:
        form = CadastroForm()
    return render(request, "estudo/cadastro.html", {"form": form})


class Entrar(LoginView):
    template_name = "estudo/entrar.html"
    authentication_form = EntrarForm
    redirect_authenticated_user = True


@login_required
def conta(request):
    perfil = perfil_de(request.user)
    if request.method == "POST":
        form = ContaForm(request.POST)
        if form.is_valid():
            request.user.first_name = form.cleaned_data["first_name"].strip()
            request.user.save(update_fields=["first_name"])
            perfil.nivel = form.cleaned_data["nivel"]
            perfil.save(update_fields=["nivel"])
            messages.success(request, "Pronto, dados atualizados.")
            return redirect("estudar")
    else:
        form = ContaForm(initial={"first_name": request.user.first_name, "nivel": perfil.nivel})
    return render(request, "estudo/conta.html", {"form": form, "perfil": perfil, "prontos": prontos()})


@login_required
def excluir_conta(request):
    user = request.user
    if user.is_staff or user.is_superuser:
        messages.error(request, "A conta de administrador não pode ser apagada por aqui. Use o /admin.")
        return redirect("conta")
    form = ExcluirContaForm(user, request.POST or None)
    if request.method == "POST" and form.is_valid():
        nome = user.get_username()
        logout(request)
        user.delete()  # apaga junto o perfil e o progresso de todos os níveis
        limpar_bloqueio(nome)
        messages.success(request, "Sua conta e todo o seu progresso foram apagados.")
        return redirect("inicio")
    progresso = Progresso.objects.filter(user=user).order_by("nivel")
    return render(request, "estudo/excluir.html", {"form": form, "progresso": progresso})


@login_required
def estudar(request, codigo=None):
    perfil = perfil_de(request.user)
    codigo = str(codigo or perfil.nivel)
    n = get_nivel(codigo)
    if n is None:
        raise Http404("Nível não encontrado")
    if not n["pronto"]:
        return render(
            request,
            "estudo/em_preparacao.html",
            {"n": n, "codigo": codigo, "perfil": perfil, "prontos": prontos()},
        )
    prog = Progresso.objects.filter(user=request.user, nivel=codigo).first()
    config = {
        "nivel": codigo,
        "uid": request.user.pk,
        "nome": request.user.first_name or request.user.get_username(),
        "api": reverse("api_progresso", args=[codigo]),
        "entrar": reverse("entrar"),
        "tracos": static(f"estudo/tracos/hsk{codigo}.json"),
        "progresso": prog.dados if prog else None,
    }
    return render(
        request,
        "estudo/app.html",
        {
            "n": n,
            "codigo": codigo,
            "perfil": perfil,
            "config": config,
            "dados_js": f"estudo/dados/hsk{codigo}.js",
            "outra_turma": codigo != perfil.nivel,
        },
    )


@require_http_methods(["GET", "PUT", "POST"])
def api_progresso(request, codigo):
    if not request.user.is_authenticated:
        return JsonResponse({"erro": "faça login de novo"}, status=401)
    n = get_nivel(codigo)
    if n is None:
        return JsonResponse({"erro": "nível não existe"}, status=404)

    if request.method == "GET":
        prog = Progresso.objects.filter(user=request.user, nivel=codigo).first()
        return JsonResponse({"dados": prog.dados if prog else {}, "atualizado": prog.atualizado if prog else None})

    if len(request.body) > MAX_CORPO:
        return JsonResponse({"erro": "envio grande demais"}, status=413)
    try:
        novo = limpar(json.loads(request.body or b"{}"))
    except (ValueError, DadosInvalidos) as e:
        return JsonResponse({"erro": f"dados inválidos: {e}"}, status=400)

    with transaction.atomic():
        prog, _ = Progresso.objects.select_for_update().get_or_create(
            user=request.user, nivel=codigo, defaults={"dados": {}}
        )
        resultado, mudou = juntar(prog.dados, novo)
        if mudou or not prog.dados:
            prog.dados = resultado
            prog.save()
    return JsonResponse({"dados": resultado, "atualizado": prog.atualizado})


def csrf_falhou(request, reason=""):
    """Formulário velho (página aberta antes de entrar, clique duplo, voltar do navegador)."""
    if request.path.startswith("/api/"):
        return JsonResponse({"erro": "sessão desatualizada, recarregue a página"}, status=403)
    if request.user.is_authenticated:
        return redirect("estudar")
    voltar = request.path if request.path.startswith("/") and not request.path.startswith("//") else "/"
    return render(request, "estudo/csrf.html", {"voltar": voltar}, status=403)
