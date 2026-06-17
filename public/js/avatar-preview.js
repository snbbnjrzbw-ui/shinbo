const avatarInput = document.querySelector('#avatar');
const avatarPreview = document.querySelector('#avatarPreview');
const avatarFallback = document.querySelector('#avatarFallback');

if (avatarInput && avatarPreview) {
  avatarInput.addEventListener('change', () => {
    const file = avatarInput.files[0];

    if (!file) {
      return;
    }

    avatarPreview.src = URL.createObjectURL(file);
    avatarPreview.classList.remove('d-none');

    if (avatarFallback) {
      avatarFallback.classList.add('d-none');
    }
  });
}
