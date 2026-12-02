// On-screen keypad + keyboard input (design §4.1). The phone's own keyboard
// never opens, so it can't cover the question.

const KEYS = [
  ['7', '8', '9', '⌫'],
  ['4', '5', '6', '/'],
  ['1', '2', '3', '−'],
  ['0', '.', 'ENTER'],
];
const MAX_LEN = 10;

export function createKeypad(container, { onChange = () => {}, onEnter = () => {} } = {}) {
  let value = '';
  let enabled = true;
  const el = document.createElement('div');
  el.className = 'keypad';
  el.innerHTML = KEYS.map(row => row.map(k => {
    const cls = k === 'ENTER' ? 'key enter' : k === '⌫' ? 'key back' : /[0-9]/.test(k) ? 'key digit' : 'key op';
    const label = k === 'ENTER' ? 'ENTER ✓' : k;
    const aria = k === '⌫' ? 'delete' : k === '−' ? 'minus' : k === '/' ? 'fraction bar' : k === '.' ? 'decimal point' : k.toLowerCase();
    return `<button type="button" class="${cls}" data-k="${k}" aria-label="${aria}">${label}</button>`;
  }).join('')).join('');
  container.appendChild(el);

  const press = k => {
    if (!enabled) return;
    if (k === 'ENTER') { if (value) onEnter(value); return; }
    if (k === '⌫') value = value.slice(0, -1);
    else if (k === '−') value = value.startsWith('-') ? value.slice(1) : '-' + value;
    else if (k === '/') { if (value && !value.includes('/') && !value.includes('.') && /\d$/.test(value)) value += '/'; }
    else if (k === '.') { if (!value.includes('.') && !value.includes('/')) value += value.replace('-', '') ? '.' : '0.'; }
    else if (value.replace('-', '').length < MAX_LEN) value += k;
    onChange(value);
  };

  const flash = k => {
    const b = el.querySelector(`[data-k="${CSS.escape(k)}"]`);
    if (!b) return;
    b.classList.add('pressed');
    setTimeout(() => b.classList.remove('pressed'), 110);
  };

  el.addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    e.preventDefault(); // keep focus/selection stable and avoid double-tap zoom
    flash(b.dataset.k);
    press(b.dataset.k);
  });
  // keyboard / screen-reader activation
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-k]');
    if (b && e.detail === 0) press(b.dataset.k);
  });

  const onKey = e => {
    if (!enabled || e.metaKey || e.ctrlKey || e.altKey) return;
    if (document.querySelector('.modal-wrap')) return;
    let k = null;
    if (/^[0-9]$/.test(e.key)) k = e.key;
    else if (e.key === 'Backspace') k = '⌫';
    else if (e.key === 'Enter') k = 'ENTER';
    else if (e.key === '/') k = '/';
    else if (e.key === '-' || e.key === '−') k = '−';
    else if (e.key === '.') k = '.';
    if (k) { e.preventDefault(); flash(k); press(k); }
  };
  document.addEventListener('keydown', onKey);

  return {
    el,
    get value() { return value; },
    clear() { value = ''; onChange(value); },
    setEnabled(on) { enabled = on; el.classList.toggle('disabled', !on); },
    destroy() { document.removeEventListener('keydown', onKey); el.remove(); },
  };
}
