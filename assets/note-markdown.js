import { createApp, h, nextTick, ref } from 'https://esm.sh/vue@3.5.25';
import MarkdownRender, { enableMermaid } from 'https://esm.sh/markstream-vue@2.0.35?deps=vue@3.5.25';

const stylesheet = 'https://cdn.jsdelivr.net/npm/markstream-vue@2.0.35/dist/index.css';

export async function renderMarkdown(source) {
  const content = source.content.textContent;
  const fallback = source.previousElementSibling;
  if (/^\s*(?:```|~~~)mermaid\b/m.test(content)) {
    enableMermaid(() => import('https://cdn.jsdelivr.net/npm/mermaid@11.12.0/dist/mermaid.esm.min.mjs')
      .then(module => module.default));
  }

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = stylesheet;
  document.head.append(link);

  const rendered = document.createElement('section');
  rendered.className = 'note-content';
  rendered.hidden = true;
  fallback.after(rendered);

  const root = document.documentElement;
  const dark = ref(['ink', 'slate'].includes(root.dataset.theme));
  const theme = new MutationObserver(() => {
    dark.value = ['ink', 'slate'].includes(root.dataset.theme);
  });
  const app = createApp({
    render: () => h(MarkdownRender, { content, final: true, htmlPolicy: 'escape', renderCodeBlocksAsPre: true, isDark: dark.value }),
  });
  try {
    app.mount(rendered);
    await nextTick();
    if (!rendered.textContent.trim()) throw new Error('Empty Markdown output');
    theme.observe(root, { attributeFilter: ['data-theme'] });
    fallback.hidden = true;
    rendered.hidden = false;
  } catch (error) {
    app.unmount();
    rendered.remove();
    link.remove();
    throw error;
  }
}
