from django.conf import settings
from django.contrib import admin
from django.urls import include, path

admin.site.site_header = "Portfolio admin"
admin.site.site_title = "Portfolio admin"

urlpatterns = [path("", include("portfolio.urls"))]

if settings.DATABASE_WRITABLE:  # Signing in has to save a session.
    urlpatterns.insert(0, path("admin/", admin.site.urls))
