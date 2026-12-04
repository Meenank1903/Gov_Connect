from django.urls import path, re_path
from . import views

urlpatterns = [
    path('', views.home, name='home'),
    path('about/', views.about, name='about'),
    path('register/', views.register, name='register'),
    path('dashboard/', views.dashboard, name='dashboard'),
    path('departments/', views.departments, name='departments'),
    path('apply/', views.apply_service, name='apply'),
    re_path(
        r'^track/(?P<application_id>[0-9]+)/$',
        views.track_application,
        name='track'
    ),
    path(
        'applications/<int:application_id>/attachment/<str:attachment_type>/',
        views.application_attachment,
        name='application_attachment'
    ),
    path('profile/', views.profile, name='profile'),
    path('profile/photo/', views.profile_photo, name='profile_photo'),
    path('logout/', views.logout_view, name='logout'),
    path(
        'save-preference/',
        views.save_preference,
        name='save_preference'
    ),
    path(
        'profile-info/',
        views.profile_info,
        name='profile_info'
    ),
]
