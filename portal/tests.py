from io import BytesIO
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest.mock import patch

from PIL import Image
from django.test import TestCase
from django.templatetags.static import static
from django.urls import reverse
from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings

from .models import Department, Service, Application
from .storage import VercelBlobStorage


class GovConnectTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='testuser',
            email='testuser@example.com',
            password='testpassword123'
        )

        self.department = Department.objects.create(
            name='Education Department',
            description='Education services'
        )

        self.service = Service.objects.create(
            department=self.department,
            name='Scholarship',
            description='Scholarship application'
        )

    def test_home_page(self):
        response = self.client.get(reverse('home'))

        self.assertEqual(response.status_code, 200)

    def test_login_required_dashboard(self):
        response = self.client.get(reverse('dashboard'))

        self.assertEqual(response.status_code, 302)

    def test_department_creation(self):
        self.assertEqual(
            self.department.name,
            'Education Department'
        )

    def test_application_creation(self):
        application = Application.objects.create(
            user=self.user,
            service=self.service,
            applicant_name='Test Citizen',
            details='Testing application'
        )

        self.assertEqual(application.status, 'Pending')

    def test_user_can_login(self):
        result = self.client.login(
            username='testuser',
            password='testpassword123'
        )

        self.assertTrue(result)

    def test_user_can_view_dashboard(self):
        self.client.login(
            username='testuser',
            password='testpassword123'
        )

        response = self.client.get(reverse('dashboard'))

        self.assertEqual(response.status_code, 200)

    def test_staff_login_redirects_to_admin(self):
        staff_user = User.objects.create_user(
            username='staffuser',
            password='testpassword123',
            is_staff=True
        )

        response = self.client.post(reverse('login'), {
            'username': 'staffuser',
            'password': 'testpassword123',
        })

        self.assertRedirects(response, reverse('admin:index'))
        self.assertTrue('_auth_user_id' in self.client.session)

    def test_admin_can_review_and_update_applications(self):
        admin_user = User.objects.create_superuser(
            username='adminuser',
            email='admin@example.com',
            password='testpassword123'
        )
        application = Application.objects.create(
            user=self.user,
            service=self.service,
            applicant_name='Test Citizen',
            details='Testing application'
        )
        self.client.force_login(admin_user)

        response = self.client.get(
            reverse('admin:portal_application_changelist')
        )
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, self.user.username)
        self.assertContains(response, self.user.email)

        response = self.client.post(
            reverse('admin:portal_application_changelist'),
            {
                'action': 'approve_applications',
                '_selected_action': [application.pk],
                'index': 0,
            },
            follow=True,
        )
        self.assertEqual(response.status_code, 200)
        application.refresh_from_db()
        self.assertEqual(application.status, 'Approved')

    def test_application_uploads_are_saved_and_access_is_owner_or_staff_only(self):
        image_buffer = BytesIO()
        Image.new('RGB', (1, 1), color='blue').save(
            image_buffer,
            format='PNG'
        )
        image_content = image_buffer.getvalue()
        document_content = b'%PDF-1.4\nsample document'

        with TemporaryDirectory() as media_root:
            with override_settings(MEDIA_ROOT=media_root):
                self.client.force_login(self.user)
                response = self.client.post(reverse('apply'), {
                    'service': self.service.pk,
                    'applicant_name': 'Test Citizen',
                    'details': 'Application with attachments',
                    'document': SimpleUploadedFile(
                        'supporting.pdf',
                        document_content,
                        content_type='application/pdf'
                    ),
                    'image': SimpleUploadedFile(
                        'supporting.png',
                        image_content,
                        content_type='image/png'
                    ),
                })

                self.assertEqual(response.status_code, 302)
                application = Application.objects.get(user=self.user)
                self.assertTrue(application.document)
                self.assertTrue(application.image)

                document_response = self.client.get(reverse(
                    'application_attachment',
                    args=(application.pk, 'document')
                ))
                self.assertEqual(document_response.status_code, 200)
                self.assertEqual(
                    b''.join(document_response.streaming_content),
                    document_content
                )
                document_response.close()

                other_user = User.objects.create_user(
                    username='otheruser',
                    password='testpassword123'
                )
                self.client.force_login(other_user)
                denied_response = self.client.get(reverse(
                    'application_attachment',
                    args=(application.pk, 'document')
                ))
                self.assertEqual(denied_response.status_code, 404)

                admin_user = User.objects.create_superuser(
                    username='attachment-admin',
                    email='admin@example.com',
                    password='testpassword123'
                )
                self.client.force_login(admin_user)
                admin_detail_response = self.client.get(reverse(
                    'admin:portal_application_change',
                    args=(application.pk,)
                ))
                self.assertEqual(admin_detail_response.status_code, 200)
                self.assertContains(
                    admin_detail_response,
                    reverse(
                        'application_attachment',
                        args=(application.pk, 'image')
                    )
                )
                admin_image_response = self.client.get(reverse(
                    'application_attachment',
                    args=(application.pk, 'image')
                ))
                self.assertEqual(admin_image_response.status_code, 200)
                self.assertEqual(
                    b''.join(admin_image_response.streaming_content),
                    image_content
                )
                admin_image_response.close()

    def test_user_can_upload_and_view_private_profile_photo(self):
        image_buffer = BytesIO()
        Image.new('RGB', (1, 1), color='green').save(
            image_buffer,
            format='PNG'
        )
        image_content = image_buffer.getvalue()

        with TemporaryDirectory() as media_root:
            with override_settings(MEDIA_ROOT=media_root):
                self.client.force_login(self.user)
                response = self.client.post(reverse('profile'), {
                    'photo': SimpleUploadedFile(
                        'profile.png',
                        image_content,
                        content_type='image/png'
                    )
                })

                self.assertRedirects(response, reverse('profile'))
                self.user.profile.refresh_from_db()
                self.assertTrue(self.user.profile.photo)
                self.assertTrue(
                    self.user.profile.photo.path.startswith(media_root)
                )

                photo_response = self.client.get(reverse('profile_photo'))
                self.assertEqual(photo_response.status_code, 200)
                self.assertEqual(
                    b''.join(photo_response.streaming_content),
                    image_content
                )
                photo_response.close()

    def test_home_page_displays_database_metrics(self):
        response = self.client.get(reverse('home'))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.context['total_departments'], 1)
        self.assertEqual(response.context['total_services'], 1)
        self.assertContains(response, 'Education Department')

    def test_departments_page_includes_service_apply_links(self):
        response = self.client.get(reverse('departments'))
        self.assertEqual(response.status_code, 200)
        expected_url = f"{reverse('apply')}?service={self.service.pk}"
        self.assertContains(response, expected_url)

    def test_apply_page_preselects_requested_service_and_validates(self):
        self.client.force_login(self.user)
        response = self.client.get(f"{reverse('apply')}?service={self.service.pk}")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.context['form'].initial.get('service'), self.service.pk)

        invalid_response = self.client.post(reverse('apply'), {
            'service': self.service.pk,
            'applicant_name': 'Jo',
            'details': 'Short name should trigger validation',
        })
        self.assertEqual(invalid_response.status_code, 200)
        self.assertFalse(invalid_response.context['form'].is_valid())
        self.assertEqual(Application.objects.count(), 0)

    def test_dashboard_and_tracking_reflect_all_status_values(self):
        Application.objects.create(
            user=self.user,
            service=self.service,
            applicant_name='Citizen One',
            details='Pending details',
            status='Pending',
        )
        Application.objects.create(
            user=self.user,
            service=self.service,
            applicant_name='Citizen Two',
            details='Review details',
            status='Under Review',
        )
        rejected_app = Application.objects.create(
            user=self.user,
            service=self.service,
            applicant_name='Citizen Three',
            details='Rejected details',
            status='Rejected',
        )

        self.client.force_login(self.user)
        dashboard_response = self.client.get(reverse('dashboard'))
        self.assertEqual(dashboard_response.status_code, 200)
        self.assertEqual(dashboard_response.context['total'], 3)
        self.assertEqual(dashboard_response.context['pending'], 1)
        self.assertEqual(dashboard_response.context['under_review'], 1)
        self.assertEqual(dashboard_response.context['approved'], 0)
        self.assertEqual(dashboard_response.context['rejected'], 1)

        track_response = self.client.get(reverse('track', args=(rejected_app.pk,)))
        self.assertEqual(track_response.status_code, 200)
        self.assertContains(track_response, 'Application Rejected')

    def test_registration_and_logout_flow(self):
        register_response = self.client.post(reverse('register'), {
            'username': 'newcitizen',
            'email': 'newcitizen@example.com',
            'password1': 'Str0ngPass!2026',
            'password2': 'Str0ngPass!2026',
        })
        self.assertRedirects(register_response, reverse('dashboard'))
        self.assertTrue(User.objects.filter(username='newcitizen').exists())

        profile_response = self.client.get(reverse('profile'))
        self.assertEqual(profile_response.status_code, 200)
        self.assertContains(profile_response, 'newcitizen@example.com')

        logout_response = self.client.post(reverse('logout'))
        self.assertRedirects(logout_response, reverse('home'))

    def test_about_page_displays_project_components_and_metrics(self):
        response = self.client.get(reverse('about'))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.context['total_departments'], 1)
        self.assertEqual(response.context['total_services'], 1)
        self.assertContains(response, 'Core Project Components')
        self.assertNotContains(response, 'Three-Tier Platform Architecture')
        self.assertContains(response, static('portal/images/banking-hub.svg'))
        self.assertContains(response, static('portal/images/banking-payments.svg'))
        self.assertContains(response, static('portal/images/banking-treasury.svg'))
        self.assertContains(response, 'Core Database Relationships')


class VercelBlobStorageTests(TestCase):
    @patch('portal.storage.blob.get_blob')
    def test_open_downloads_from_private_blob_storage(self, get_blob):
        get_blob.return_value = SimpleNamespace(body=b'private bytes')

        stored_file = VercelBlobStorage().open('profile_photos/avatar.png')

        self.assertEqual(stored_file.read(), b'private bytes')
        get_blob.assert_called_once_with(
            'profile_photos/avatar.png',
            access='private',
        )

    @patch('portal.storage.blob.put_blob')
    def test_save_uploads_privately_and_returns_blob_path(self, put_blob):
        put_blob.return_value = SimpleNamespace(
            pathname='profile_photos/avatar-random.png'
        )
        content = SimpleUploadedFile(
            'avatar.png',
            b'private bytes',
            content_type='image/png',
        )

        saved_name = VercelBlobStorage()._save(
            'profile_photos/avatar.png',
            content,
        )

        self.assertEqual(saved_name, 'profile_photos/avatar-random.png')
        put_blob.assert_called_once_with(
            'profile_photos/avatar.png',
            b'private bytes',
            access='private',
            add_random_suffix=True,
            content_type='image/png',
        )

    def test_private_profile_file_url_uses_authenticated_route(self):
        self.assertEqual(
            VercelBlobStorage().url('profile_photos/avatar.png'),
            reverse('profile_photo'),
        )

    def test_private_application_file_url_uses_access_controlled_route(self):
        application = Application.objects.create(
            user=User.objects.create_user(username='blob-file-owner'),
            service=Service.objects.create(
                department=Department.objects.create(
                    name='Blob Test Department',
                    description='Test department',
                ),
                name='Blob Test Service',
                description='Test service',
            ),
            applicant_name='Test Applicant',
            details='Test application',
            document='applications/documents/supporting.pdf',
        )

        self.assertEqual(
            VercelBlobStorage().url(application.document.name),
            reverse(
                'application_attachment',
                args=(application.pk, 'document'),
            ),
        )
