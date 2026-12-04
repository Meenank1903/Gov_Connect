from django.db import models
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.core.validators import FileExtensionValidator


def validate_document_size(upload):
    if upload.size > 10 * 1024 * 1024:
        raise ValidationError('Document must be 10 MB or smaller.')


def validate_image_size(upload):
    if upload.size > 5 * 1024 * 1024:
        raise ValidationError('Image must be 5 MB or smaller.')


class Department(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField()

    def __str__(self):
        return self.name


class Service(models.Model):
    department = models.ForeignKey(
        Department,
        on_delete=models.CASCADE,
        related_name='services'
    )
    name = models.CharField(max_length=150)
    description = models.TextField()

    def __str__(self):
        return self.name


class Application(models.Model):
    STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('Under Review', 'Under Review'),
        ('Approved', 'Approved'),
        ('Rejected', 'Rejected'),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE
    )
    service = models.ForeignKey(
        Service,
        on_delete=models.CASCADE
    )
    applicant_name = models.CharField(max_length=100)
    details = models.TextField()
    document = models.FileField(
        upload_to='applications/documents/',
        blank=True,
        validators=[
            FileExtensionValidator(allowed_extensions=['pdf']),
            validate_document_size,
        ],
        help_text='Optional PDF document, maximum 10 MB.',
    )
    image = models.ImageField(
        upload_to='applications/images/',
        blank=True,
        validators=[
            FileExtensionValidator(
                allowed_extensions=['jpg', 'jpeg', 'png', 'webp']
            ),
            validate_image_size,
        ],
        help_text='Optional JPG, PNG, or WebP image, maximum 5 MB.',
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='Pending'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Application #{self.id}"


class UserProfile(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='profile'
    )
    photo = models.ImageField(
        upload_to='profile_photos/',
        blank=True,
        validators=[
            FileExtensionValidator(
                allowed_extensions=['jpg', 'jpeg', 'png', 'webp']
            ),
            validate_image_size,
        ],
        help_text='Optional JPG, PNG, or WebP image, maximum 5 MB.',
    )

    def __str__(self):
        return f"Profile for {self.user.username}"
