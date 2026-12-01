(() => {
  'use strict';

  const EXCLUDED_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA']);
  const currencyPattern = /€|\bEUR\b/i;
  const replaceCurrency = value => String(value || '')
    .replace(/\s*€\s*/g, ' DA')
    .replace(/\bEUR\b/gi, 'DA');

  function replaceCurrencyText(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        return EXCLUDED_TAGS.has(node.parentElement?.tagName)
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      if (currencyPattern.test(node.nodeValue || '')) {
        node.nodeValue = replaceCurrency(node.nodeValue);
      }
    }
  }

  function start() {
    if (!document.body) return;
    replaceCurrencyText(document.body);

    const observer = new MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'characterData' && record.target.nodeType === Node.TEXT_NODE) {
          if (currencyPattern.test(record.target.nodeValue || '')
              && !EXCLUDED_TAGS.has(record.target.parentElement?.tagName)) {
            record.target.nodeValue = replaceCurrency(record.target.nodeValue);
          }
        }
        for (const added of record.addedNodes || []) {
          if (added.nodeType === Node.TEXT_NODE) {
            if (currencyPattern.test(added.nodeValue || '')
                && !EXCLUDED_TAGS.has(added.parentElement?.tagName)) {
              added.nodeValue = replaceCurrency(added.nodeValue);
            }
          } else if (added.nodeType === Node.ELEMENT_NODE && !EXCLUDED_TAGS.has(added.tagName)) {
            replaceCurrencyText(added);
          }
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
