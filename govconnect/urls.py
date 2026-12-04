from django.contrib import admin
from django.urls import path, include, re_path
from django.views.generic import RedirectView
from portal.views import SessionLoginView

urlpatterns = [

    path('admin/', admin.site.urls),

    path('', include('portal.urls')),

    path(
        'login/',
        SessionLoginView.as_view(),
        name='login'
    ),

    re_path(
        r'^api/index(?:\.py)?$',
        RedirectView.as_view(url='/', permanent=False)
    ),
    path(
        'api/index.py/login/',
        SessionLoginView.as_view(),
        name='api_login'
    ),
    path('api/index.py/', include('portal.urls')),
]
