const companion = document.querySelector('[data-notes-rimi]');
const launcher = companion.querySelector('.notes-rimi-launcher');
const dialog = companion.querySelector('dialog');
const frame = dialog.querySelector('iframe');
const pending = dialog.querySelector('.notes-rimi-pending');
const status = pending.querySelector('[role="status"]');
const fallback = pending.querySelector('a');
let ready = false;
let loadTimeout;

function tellRimi(event) {
  frame.contentWindow?.postMessage(event, window.location.origin);
}

async function closeDialog() {
  if (!dialog.open || dialog.hasAttribute('data-closing')) return;
  const { opacity, transform } = getComputedStyle(dialog);
  dialog.style.setProperty('--exit-opacity', opacity);
  dialog.style.setProperty('--exit-transform', transform);
  dialog.setAttribute('data-closing', '');
  tellRimi('rimi:close');
  await Promise.allSettled(
    dialog.getAnimations().map((animation) => animation.finished),
  );
  dialog.close();
  dialog.removeAttribute('data-closing');
  dialog.style.removeProperty('--exit-opacity');
  dialog.style.removeProperty('--exit-transform');
}

launcher.addEventListener('click', () => {
  dialog.showModal();
  launcher.setAttribute('aria-expanded', 'true');
  if (ready) {
    tellRimi('rimi:open');
    return;
  }
  if (!frame.hasAttribute('src')) frame.src = '/rimi/';
  loadTimeout = window.setTimeout(() => {
    status.textContent = 'Rimi 暂时没有加载成功。';
    fallback.hidden = false;
  }, 8000);
});

dialog.addEventListener('click', (event) => {
  if (event.target === dialog) void closeDialog();
});
dialog.addEventListener('cancel', (event) => {
  event.preventDefault();
  void closeDialog();
});
dialog
  .querySelector('.notes-rimi-dismiss')
  .addEventListener('click', closeDialog);
dialog.addEventListener('close', () => {
  window.clearTimeout(loadTimeout);
  launcher.setAttribute('aria-expanded', 'false');
  launcher.focus({ preventScroll: true });
});

window.addEventListener('message', (event) => {
  if (
    event.origin !== window.location.origin ||
    event.source !== frame.contentWindow
  )
    return;
  if (event.data === 'rimi:ready') {
    ready = true;
    window.clearTimeout(loadTimeout);
    frame.hidden = false;
    pending.hidden = true;
    if (dialog.open && !dialog.hasAttribute('data-closing'))
      tellRimi('rimi:open');
  }
  if (event.data === 'rimi:closed') void closeDialog();
});

launcher.hidden = false;
