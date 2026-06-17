const statusCards = document.querySelectorAll('[data-status-card]');
const statusPanel = document.querySelector('#statusDetailPanel');
const statusTitle = document.querySelector('#statusDetailTitle');
const statusList = document.querySelector('#statusDetailList');
const statusClose = document.querySelector('#statusDetailClose');

function closeStatusPanel() {
  if (!statusPanel) {
    return;
  }

  statusPanel.hidden = true;
  statusCards.forEach((card) => card.setAttribute('aria-expanded', 'false'));
}

statusCards.forEach((card) => {
  card.addEventListener('click', () => {
    const isOpen = card.getAttribute('aria-expanded') === 'true';

    if (isOpen) {
      closeStatusPanel();
      return;
    }

    const label = card.querySelector('span') ? card.querySelector('span').textContent : 'Status';
    const list = card.querySelector('.metric-popover-list');

    statusCards.forEach((item) => item.setAttribute('aria-expanded', 'false'));
    card.setAttribute('aria-expanded', 'true');

    statusTitle.textContent = `${label} users`;
    statusList.innerHTML = list ? list.innerHTML : '<p class="empty-mini">表示できるユーザーがいません。</p>';
    statusPanel.hidden = false;
  });
});

if (statusClose) {
  statusClose.addEventListener('click', closeStatusPanel);
}
