from django.contrib import admin
from django.urls import path, include
from portal.views import SessionLoginView

urlpatterns = [

    path('admin/', admin.site.urls),

    path('', include('portal.urls')),

    path(
        'login/',
        SessionLoginView.as_view(),
        name='login'
    ),

]
