'use strict';
const Dil = (() => {
  const key = 'foto-frame.dil';
  const detect = (device) => {
    try {
      const locale = device?.language || device?.languages?.[0];
      return /^tr(?:[-_]|$)/i.test(locale) ? 'tr' : 'en';
    } catch {
      return 'en';
    }
  };
  const system = detect(globalThis.navigator);
  let preference = 'auto';
  try {
    const stored = typeof document !== 'undefined' && localStorage.getItem(key);
    if (stored === 'tr' || stored === 'en') preference = stored;
  } catch {}
  const language = () => (preference === 'auto' ? system : preference);
  const t = (tr, en) => (language() === 'tr' ? tr : en);
  function select(value) {
    preference = ['tr', 'en'].includes(value) ? value : 'auto';
    if (typeof document === 'undefined') return;
    try {
      if (preference === 'auto') localStorage.removeItem(key);
      else localStorage.setItem(key, preference);
    } catch {}
  }

  // Keep the original Turkish text nodes, including any adjacent button icons.
  function bindPage(onChange) {
    const controls = document.getElementById('language');
    const labels = [];
    for (const el of document.querySelectorAll('[data-en]')) {
      const node = [...el.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
      const original = node.textContent;
      labels.push(() => {
        node.textContent = t(original, el.dataset.en);
      });
    }
    for (const [key, attr] of [
      ['data-en-title', 'title'],
      ['data-en-label', 'aria-label'],
    ]) {
      for (const el of document.querySelectorAll('[' + key + ']')) {
        const original = el.getAttribute(attr);
        labels.push(() => el.setAttribute(attr, t(original, el.getAttribute(key))));
      }
    }
    function apply() {
      document.documentElement.lang = language();
      for (const update of labels) update();
      for (const button of document.querySelectorAll('button[title]'))
        button.setAttribute('aria-label', button.title);
      controls.value = preference;
      controls.options[0].textContent = t('Otomatik', 'Automatic') + ' (' + system.toUpperCase() + ')';
      document.getElementById('langCode').textContent = language().toUpperCase();
    }
    controls.onchange = () => {
      select(controls.value);
      apply();
      onChange();
    };
    apply();
  }
  return { detect, language, select, t, bindPage };
})();
