/* Gmail addresses in the contact block: plain text, never a mailto link (owner's rule). Clicking one copies it to the
   clipboard and shows "Đã chép" / "Copied" next to it for a moment, in the page's current language (<html lang>).
   Markup:
     <button type="button" class="mail" data-copy="…">…</button><span class="copied" role="status" aria-live="polite"></span>
   Loaded with its own <script type="module"> tag so tools/stamp.py stamps it. Same file as in DownloadTool_Exomaly
   (site/assets/js/copymail.js), VideoUploaderTool_Exomaly and ImageUpscaleTool_Exomaly. */
const SHOW_MS = 2000;
const TEXT = {
  vi: { copied: 'Đã chép', copyFail: 'Không chép được, hãy chọn rồi chép tay' },
  en: { copied: 'Copied', copyFail: 'Could not copy; select it and copy by hand' },
};

/** @param {'copied' | 'copyFail'} key @returns {string} the message in the page's current language */
function text(key) {
  return TEXT[document.documentElement.lang === 'en' ? 'en' : 'vi'][key];
}

/**
 * Writes text to the clipboard. Falls back to a hidden textarea + execCommand when the Clipboard API is missing or
 * refuses (older browsers, some in-app browsers such as Zalo's or Facebook's).
 * @param {string} value
 * @returns {Promise<void>} rejects when neither way worked
 */
async function writeClipboard(value) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(value); return; }
  } catch (e) {
    console.warn('copymail: Clipboard API refused, trying execCommand', e);
  }
  const ta = document.createElement('textarea');
  ta.value = value;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.append(ta);
  ta.select();
  try {
    if (!document.execCommand('copy')) throw new Error('execCommand("copy") returned false');
  } finally {
    ta.remove();
  }
}

/**
 * Shows a short note in the status span right after the button, then clears it.
 * @param {HTMLElement} btn
 * @param {string} message
 * @returns {void}
 */
function flash(btn, message) {
  const note = btn.nextElementSibling;
  if (!note || !note.classList.contains('copied')) return;
  note.textContent = message;
  clearTimeout(Number(note.dataset.timer));
  note.dataset.timer = String(setTimeout(() => { note.textContent = ''; }, SHOW_MS));
}

document.querySelectorAll('button[data-copy]').forEach(btn => btn.addEventListener('click', async () => {
  try {
    await writeClipboard(btn.dataset.copy);
    flash(btn, text('copied'));
  } catch (e) {
    console.error('copymail: could not copy the address', e);
    flash(btn, text('copyFail'));
  }
}));
