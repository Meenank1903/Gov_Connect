from django.core.files.base import ContentFile
from django.core.files.storage import Storage
from django.urls import reverse
from vercel.blob import sync as blob


class VercelBlobStorage(Storage):
    def _open(self, name, mode='rb'):
        result = blob.get_blob(name, access='private')
        return ContentFile(result.body, name=name)

    def _save(self, name, content):
        body = b''.join(content.chunks())
        result = blob.put_blob(
            name,
            body,
            access='private',
            add_random_suffix=True,
            content_type=getattr(content, 'content_type', None),
        )
        return result.pathname

    def delete(self, name):
        blob.delete_blob(name)

    def exists(self, name):
        try:
            blob.head_blob(name)
        except blob.BlobNotFoundError:
            return False
        return True

    def size(self, name):
        return blob.head_blob(name).size

    def url(self, name):
        if name.startswith('profile_photos/'):
            return reverse('profile_photo')

        attachment_routes = {
            'applications/documents/': 'document',
            'applications/images/': 'image',
        }
        for prefix, attachment_type in attachment_routes.items():
            if name.startswith(prefix):
                from .models import Application

                application_id = (
                    Application.objects.filter(
                        **{attachment_type: name}
                    )
                    .values_list('pk', flat=True)
                    .first()
                )
                if application_id is not None:
                    return reverse(
                        'application_attachment',
                        args=(application_id, attachment_type),
                    )
                break

        raise ValueError('No authenticated download route exists for this file.')
