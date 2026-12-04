from django.contrib import admin
from django.utils.html import format_html
from django.urls import reverse
from .models import Department, Service, Application


@admin.register(Department)
class DepartmentAdmin(admin.ModelAdmin):
    list_display = ('id', 'name')


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'department')


@admin.register(Application)
class ApplicationAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'applicant_name',
        'user',
        'user_email',
        'service',
        'status',
        'created_at'
    )

    list_filter = ('status', 'service')
    search_fields = (
        'applicant_name',
        'user__username',
        'user__email',
        'service__name',
    )
    actions = ('approve_applications', 'reject_applications')
    fields = (
        'user',
        'service',
        'applicant_name',
        'details',
        'status',
        'document_link',
        'image_link',
        'created_at',
    )
    readonly_fields = ('document_link', 'image_link', 'created_at')

    @admin.display(description='Applicant email', ordering='user__email')
    def user_email(self, obj):
        return obj.user.email

    @admin.display(description='Supporting document')
    def document_link(self, obj):
        if not obj.document:
            return 'No document uploaded'
        return format_html(
            '<a href="{}">Download PDF</a>',
            reverse(
                'application_attachment',
                args=(obj.pk, 'document')
            )
        )

    @admin.display(description='Supporting image')
    def image_link(self, obj):
        if not obj.image:
            return 'No image uploaded'
        return format_html(
            '<a href="{}">View image</a>',
            reverse(
                'application_attachment',
                args=(obj.pk, 'image')
            )
        )

    @admin.action(description='Approve selected applications')
    def approve_applications(self, request, queryset):
        queryset.update(status='Approved')

    @admin.action(description='Reject selected applications')
    def reject_applications(self, request, queryset):
        queryset.update(status='Rejected')
