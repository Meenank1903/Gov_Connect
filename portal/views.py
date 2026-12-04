from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth import login, logout
from django.contrib.auth.decorators import login_required
from django.contrib.auth.models import User
from django.contrib.auth.views import LoginView
from django.contrib import messages
from django.http import FileResponse, Http404, HttpResponse
from django.urls import reverse
from django.views.decorators.http import require_POST
from .models import Department, Service, Application, UserProfile
from .forms import ApplicationForm, ProfilePhotoForm, RegisterForm


class SessionLoginView(LoginView):
    template_name = 'portal/login.html'

    def get_success_url(self):
        if self.request.user.is_staff:
            return reverse('admin:index')
        return super().get_success_url()

    def form_valid(self, form):
        response = super().form_valid(form)
        self.request.session['username'] = self.request.user.username
        return response


def home(request):
    departments = Department.objects.prefetch_related('services')

    return render(request, 'portal/home.html', {
        'departments': departments,
        'total_departments': departments.count(),
        'total_services': Service.objects.count(),
        'total_applications': Application.objects.count(),
        'total_citizens': User.objects.filter(is_staff=False).count(),
    })


def about(request):
    departments = Department.objects.prefetch_related('services')

    return render(request, 'portal/about.html', {
        'departments': departments,
        'total_departments': departments.count(),
        'total_services': Service.objects.count(),
        'total_applications': Application.objects.count(),
        'total_citizens': User.objects.filter(is_staff=False).count(),
    })


def register(request):
    if request.method == 'POST':
        form = RegisterForm(request.POST)

        if form.is_valid():
            user = form.save()
            login(request, user)
            request.session['username'] = request.user.username

            return redirect('dashboard')

    else:
        form = RegisterForm()

    return render(request, 'portal/register.html', {
        'form': form
    })


@login_required
def dashboard(request):
    applications = Application.objects.filter(
        user=request.user
    ).select_related('service', 'service__department').order_by('-created_at')

    context = {
        'applications': applications,
        'total': applications.count(),
        'pending': applications.filter(
            status='Pending'
        ).count(),
        'under_review': applications.filter(
            status='Under Review'
        ).count(),
        'approved': applications.filter(
            status='Approved'
        ).count(),
        'rejected': applications.filter(
            status='Rejected'
        ).count(),
        'departments': Department.objects.prefetch_related('services'),
    }

    return render(
        request,
        'portal/dashboard.html',
        context
    )


def departments(request):
    all_departments = Department.objects.prefetch_related(
        'services'
    )

    return render(request, 'portal/departments.html', {
        'departments': all_departments
    })


@login_required
def apply_service(request):
    services = Service.objects.select_related('department').order_by(
        'department__name',
        'name'
    )
    services_meta = [
        {
            'id': svc.id,
            'name': svc.name,
            'department': svc.department.name,
            'description': svc.description,
        }
        for svc in services
    ]

    if request.method == 'POST':
        form = ApplicationForm(request.POST, request.FILES)

        if form.is_valid():
            application = form.save(commit=False)
            application.user = request.user
            application.save()

            messages.success(
                request,
                'Your application was submitted successfully.'
            )

            return redirect(
                'track',
                application_id=application.id
            )

    else:
        initial = {}
        selected_service_id = request.GET.get('service')
        if selected_service_id and selected_service_id.isdigit():
            if services.filter(pk=int(selected_service_id)).exists():
                initial['service'] = int(selected_service_id)
        form = ApplicationForm(initial=initial)

    return render(request, 'portal/apply.html', {
        'form': form,
        'services_meta': services_meta,
    })


@login_required
def track_application(request, application_id):
    application = get_object_or_404(
        Application.objects.select_related('service', 'service__department'),
        id=application_id,
        user=request.user
    )

    return render(request, 'portal/track.html', {
        'application': application
    })


@login_required
def application_attachment(request, application_id, attachment_type):
    application = get_object_or_404(Application, id=application_id)
    if not request.user.is_staff and application.user_id != request.user.id:
        raise Http404

    if attachment_type not in ('document', 'image'):
        raise Http404

    attachment = getattr(application, attachment_type)
    if not attachment:
        raise Http404

    return FileResponse(
        attachment.open('rb'),
        as_attachment=attachment_type == 'document',
        filename=attachment.name.rsplit('/', 1)[-1],
    )


@login_required
def profile(request):
    profile, _ = UserProfile.objects.get_or_create(user=request.user)

    if request.method == 'POST':
        form = ProfilePhotoForm(
            request.POST,
            request.FILES,
            instance=profile
        )
        if form.is_valid():
            previous_photo = profile.photo.name
            profile = form.save()
            if previous_photo and previous_photo != profile.photo.name:
                profile.photo.storage.delete(previous_photo)
            messages.success(request, 'Your profile photo was updated.')
            return redirect('profile')
    else:
        form = ProfilePhotoForm(instance=profile)

    user_applications = Application.objects.filter(user=request.user)

    return render(request, 'portal/profile.html', {
        'form': form,
        'profile': profile,
        'application_count': user_applications.count(),
        'approved_count': user_applications.filter(status='Approved').count(),
        'pending_count': user_applications.filter(status='Pending').count(),
    })


@login_required
def profile_photo(request):
    profile = get_object_or_404(UserProfile, user=request.user)
    if not profile.photo:
        raise Http404

    return FileResponse(
        profile.photo.open('rb'),
        filename=profile.photo.name.rsplit('/', 1)[-1],
    )


@require_POST
def logout_view(request):
    logout(request)

    return redirect('home')


@login_required
def save_preference(request):
    if request.method == 'POST':
        preference = request.POST.get('preference', 'light')

        if preference not in ['light', 'compact']:
            preference = 'light'

        request.session['layout_preference'] = preference

        response = redirect('dashboard')

        response.set_cookie(
            'layout_preference',
            preference,
            max_age=30 * 24 * 60 * 60,
            httponly=True,
            samesite='Lax'
        )

        return response

    return redirect('dashboard')


def profile_info(request):
    return HttpResponse(
        "GovConnect: Centralized Government Service Portal"
    )
