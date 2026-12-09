import React, { useMemo } from 'react';
import DOMPurify from 'dompurify';

/**
 * Rendu Markdown minimal sécurisé (F1).
 * Pas d'exécution HTML/JS/JSX du modèle.
 */
function toSafeHtml(src) {
  const text = String(src || '');
  // Escape first
  let html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Code fences
  html = html.replace(/```([\s\S]*?)```/g, (_, code) => `<pre><code>${code}</code></pre>`);
  // Inline code
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  // Headings
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
  html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
  html = html.replace(/^# (.+)$/gm, '<h2>$1</h2>');
  // Bold / italic
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  // Quotes
  html = html.replace(/^&gt; (.+)$/gm, '<blockquote>$1</blockquote>');
  // Unordered lists (simple)
  html = html.replace(/^(?:- |\* )(.+)$/gm, '<li>$1</li>');
  html = html.replace(/(?:<li>.*<\/li>\n?)+/g, (block) => `<ul>${block}</ul>`);
  // Paragraphs
  html = html
    .split(/\n{2,}/)
    .map((chunk) => {
      if (/^<(h2|h3|ul|pre|blockquote)/.test(chunk.trim())) return chunk;
      return `<p>${chunk.replace(/\n/g, '<br/>')}</p>`;
    })
    .join('\n');

  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      'p',
      'br',
      'strong',
      'em',
      'code',
      'pre',
      'ul',
      'ol',
      'li',
      'h2',
      'h3',
      'blockquote',
      'table',
      'thead',
      'tbody',
      'tr',
      'th',
      'td',
    ],
    ALLOWED_ATTR: [],
  });
}

export default function SafeMarkdown({ text, className = '' }) {
  const html = useMemo(() => toSafeHtml(text), [text]);
  return (
    <div
      className={`mi-safe-md ${className}`.trim()}
      // Contenu purifié — pas de JSX modèle
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
