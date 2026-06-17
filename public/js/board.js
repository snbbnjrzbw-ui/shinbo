const tweetContent = document.querySelector('#tweetContent');
const tweetCount = document.querySelector('#tweetCount');
const tweetImage = document.querySelector('#tweetImage');
const tweetImagePreview = document.querySelector('#tweetImagePreview');
const tweetImagePreviewImg = tweetImagePreview ? tweetImagePreview.querySelector('img') : null;
const tweetImageClear = document.querySelector('#tweetImageClear');

function updateTweetCount() {
  if (!tweetContent || !tweetCount) {
    return;
  }

  tweetCount.textContent = `${tweetContent.value.length} / 280`;
}

if (tweetContent) {
  tweetContent.addEventListener('input', updateTweetCount);
  updateTweetCount();
}

if (tweetImage && tweetImagePreview && tweetImagePreviewImg) {
  tweetImage.addEventListener('change', () => {
    const file = tweetImage.files[0];

    if (!file) {
      return;
    }

    tweetImagePreviewImg.src = URL.createObjectURL(file);
    tweetImagePreview.hidden = false;
  });
}

if (tweetImageClear && tweetImage && tweetImagePreview) {
  tweetImageClear.addEventListener('click', () => {
    tweetImage.value = '';
    tweetImagePreview.hidden = true;
  });
}

document.querySelectorAll('[data-reply-toggle]').forEach((button) => {
  button.addEventListener('click', () => {
    const postId = button.dataset.replyToggle;
    const form = document.querySelector(`[data-reply-form="${postId}"]`);

    if (form) {
      form.hidden = !form.hidden;
      const input = form.querySelector('input[name="content"]');

      if (!form.hidden && input) {
        input.focus();
      }
    }
  });
});
