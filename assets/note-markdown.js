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
  let mounted = false;
  try {
    await new Promise((resolve, reject) => {
      link.onload = resolve;
      link.onerror = () => reject(new Error('Could not load Markdown styles'));
      document.head.append(link);
    });
    dark.value = ['ink', 'slate'].includes(root.dataset.theme);
    app.mount(rendered);
    mounted = true;
    await nextTick();
    if (!rendered.textContent.trim()) throw new Error('Empty Markdown output');
    theme.observe(root, { attributeFilter: ['data-theme'] });
    fallback.hidden = true;
    rendered.hidden = false;
  } catch (error) {
    if (mounted) app.unmount();
    rendered.remove();
    link.remove();
    throw error;
  }
}
