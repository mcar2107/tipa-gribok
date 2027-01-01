import html from '../index.html';

import.meta.webpackHot?.accept('../index.html', () => {
  const next = new DOMParser().parseFromString(html, 'text/html');
  const canvas = document.querySelector('canvas')!;
  const replacement = next.querySelector('canvas');

  if (!replacement) return;

  // Keep the existing 2D context and input handlers when the template changes.
  for (const name of canvas.getAttributeNames()) {
    if (!replacement.hasAttribute(name)) canvas.removeAttribute(name);
  }

  for (const attr of Array.from(replacement.attributes)) {
    if (canvas.getAttribute(attr.name) !== attr.value)
      canvas.setAttribute(attr.name, attr.value);
  }

  replacement.replaceWith(canvas);
  document.head.replaceWith(next.head);
  document.body.replaceWith(next.body);
});
