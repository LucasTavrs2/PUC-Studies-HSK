from django.contrib.auth import views as auth_views
from django.urls import path, reverse_lazy

from . import conversa, views

urlpatterns = [
    path("", views.inicio, name="inicio"),
    path("cadastro/", views.cadastro, name="cadastro"),
    path("entrar/", views.Entrar.as_view(), name="entrar"),
    path("sair/", auth_views.LogoutView.as_view(), name="sair"),
    path("conta/", views.conta, name="conta"),
    path("conta/excluir/", views.excluir_conta, name="excluir_conta"),
    path(
        "conta/senha/",
        auth_views.PasswordChangeView.as_view(
            template_name="estudo/senha.html", success_url=reverse_lazy("senha_ok")
        ),
        name="senha",
    ),
    path(
        "conta/senha/ok/",
        auth_views.PasswordChangeDoneView.as_view(template_name="estudo/senha_ok.html"),
        name="senha_ok",
    ),
    path("estudar/", views.estudar, name="estudar"),
    path("estudar/hsk<int:codigo>/", views.estudar, name="estudar_nivel"),
    path("api/progresso/<str:codigo>/", views.api_progresso, name="api_progresso"),
    path("conversa/", conversa.conversa, name="conversa"),
    path("api/conversa/turno/", conversa.api_turno, name="conversa_turno"),
    path("api/conversa/voz/", conversa.api_voz, name="conversa_voz"),
    path("api/conversa/perfil/", conversa.api_perfil, name="conversa_perfil"),
    path("api/conversa/fim/", conversa.api_fim, name="conversa_fim"),
    path("api/conversa/memoria/", conversa.api_memoria, name="conversa_memoria"),
]
