(() => {
  'use strict';
  const replaceCurrencyText = root => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      if (/€|\bEUR\b/i.test(node.nodeValue || '')) {
        node.nodeValue = node.nodeValue.replace(/\s*€\s*/g, ' DA').replace(/\bEUR\b/gi, 'DA');
      }
    }
  };
  const apply = () => replaceCurrencyText(document.body);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply, { once: true });
  else apply();
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'characterData' && record.target.nodeType === Node.TEXT_NODE) {
        const value = record.target.nodeValue || '';
        if (/€|\bEUR\b/i.test(value)) record.target.nodeValue = value.replace(/\s*€\s*/g, ' DA').replace(/\bEUR\b/gi, 'DA');
      }
      for (const added of record.addedNodes || []) {
        if (added.nodeType === Node.TEXT_NODE) {
          const value = added.nodeValue || '';
          if (/€|\bEUR\b/i.test(value)) added.nodeValue = value.replace(/\s*€\s*/g, ' DA').replace(/\bEUR\b/gi, 'DA');
        } else if (added.nodeType === Node.ELEMENT_NODE) replaceCurrencyText(added);
      }
    }
  });
  const startObserver = () => { if (document.body) observer.observe(document.body, { childList: true, subtree: true, characterData: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startObserver, { once: true });
  else startObserver();
})();
