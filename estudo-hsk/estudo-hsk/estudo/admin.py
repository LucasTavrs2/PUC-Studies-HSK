from django.contrib import admin

from .models import Perfil, Progresso


@admin.register(Perfil)
class PerfilAdmin(admin.ModelAdmin):
    list_display = ("user", "nome", "nivel", "criado")
    list_filter = ("nivel",)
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
