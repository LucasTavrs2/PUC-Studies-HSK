from django.contrib import admin
from django.urls import include, path

admin.site.site_header = "Estudo HSK · administração"
admin.site.site_title = "Estudo HSK"
admin.site.index_title = "Contas e progresso"

urlpatterns = [
    path("admin/", admin.site.urls),
    path("", include("estudo.urls")),
]
