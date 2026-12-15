from django.contrib import admin

from .models import BloqueioLogin, Perfil, Progresso, UsoConversa


@admin.register(Perfil)
class PerfilAdmin(admin.ModelAdmin):
    list_display = ("user", "nome", "nivel", "conversa", "criado")
    list_filter = ("nivel", "conversa")
    list_editable = ("conversa",)
    search_fields = ("user__username", "user__first_name")

    @admin.display(description="nome")
    def nome(self, obj):
        return obj.user.first_name


@admin.register(Progresso)
class ProgressoAdmin(admin.ModelAdmin):
    list_display = ("user", "nivel", "resumo", "atualizado")
    list_filter = ("nivel",)
    search_fields = ("user__username",)
    readonly_fields = ("atualizado",)


@admin.register(BloqueioLogin)
class BloqueioLoginAdmin(admin.ModelAdmin):
    """Apague a linha de alguém para liberar o login antes dos 15 minutos."""

    list_display = ("usuario", "falhas", "ultima_falha", "bloqueado_ate")
    search_fields = ("usuario",)
    readonly_fields = ("usuario", "falhas", "ultima_falha", "bloqueado_ate")


@admin.register(UsoConversa)
class UsoConversaAdmin(admin.ModelAdmin):
    list_display = ("user", "dia", "falas", "voz_caracteres")
    list_filter = ("dia",)
    search_fields = ("user__username",)
    readonly_fields = ("user", "dia", "falas", "voz_caracteres")
