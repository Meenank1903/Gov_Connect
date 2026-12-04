from django import forms
from django.contrib.auth.forms import UserCreationForm
from django.contrib.auth.models import User
from .models import Application, UserProfile


class RegisterForm(UserCreationForm):
    email = forms.EmailField(
        required=True,
        widget=forms.EmailInput(attrs={'placeholder': 'citizen@example.com'})
    )

    class Meta:
        model = User
        fields = ['username', 'email', 'password1', 'password2']

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields['username'].widget.attrs.setdefault('placeholder', 'Choose a unique username')
        self.fields['password1'].widget.attrs.setdefault('placeholder', 'Create a strong password')
        self.fields['password2'].widget.attrs.setdefault('placeholder', 'Re-enter your password')


class ApplicationForm(forms.ModelForm):
    class Meta:
        model = Application
        fields = [
            'service',
            'applicant_name',
            'details',
            'document',
            'image',
        ]
        widgets = {
            'applicant_name': forms.TextInput(
                attrs={'placeholder': 'Full name of the applicant'}
            ),
            'details': forms.Textarea(
                attrs={
                    'rows': 5,
                    'placeholder': 'Provide clear details, purpose, and supporting context for your service request...'
                }
            ),
            'document': forms.ClearableFileInput(
                attrs={'accept': 'application/pdf,.pdf'}
            ),
            'image': forms.ClearableFileInput(
                attrs={'accept': 'image/jpeg,image/png,image/webp'}
            ),
        }

    def clean_applicant_name(self):
        name = self.cleaned_data['applicant_name'].strip()

        if len(name) < 3:
            raise forms.ValidationError(
                "Name must contain at least 3 characters."
            )

        return name


class ProfilePhotoForm(forms.ModelForm):
    class Meta:
        model = UserProfile
        fields = ['photo']
        widgets = {
            'photo': forms.ClearableFileInput(
                attrs={'accept': 'image/jpeg,image/png,image/webp'}
            )
        }