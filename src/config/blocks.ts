export type Block = {
  type: string;
  title?: string;
  text?: string;
  credit?: string;
  image?: string;
  alt?: string;
  file?: string;
  url?: string;
  unit?: string;
  value?: string;
  columns?: string[];
  rows?: { cells?: string[] }[];
  items?: { label?: string; value?: number; image?: string; alt?: string; date?: string; title?: string }[];
  visible?: boolean;
  desktop?: string;
  mobile?: string;
  align?: string;
  tone?: string;
  size?: string;
  ratio?: string;
};

type Context = {
  asset: (path: string) => string;
  works?: { title: string; href: string }[];
};

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (input: unknown) =>
  String(input ?? '').replace(/[&<>"']/g, (value) => entities[value as keyof typeof entities]);
const choice = (value: string | undefined, allowed: string[]) =>
  value && allowed.includes(value) ? value : allowed[0];

export function safeUrl(value?: string, allowBlob = false) {
  if (!value || /[\\\u0000-\u0020]/.test(value)) return '';
  if (/^\/(?!\/)/.test(value)) return value;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' || (allowBlob && url.protocol === 'blob:')) return url.href;
  } catch {}
  return '';
}

function media(path: string | undefined, context: Context) {
  return escapeHtml(path ? safeUrl(context.asset(path), true) : '');
}

function image(path: string | undefined, alt: string | undefined, context: Context) {
  const source = media(path, context);
  return source ? '<img src="' + source + '" alt="' + escapeHtml(alt) + '" loading="lazy" decoding="async">' : '';
}

function video(value: string | undefined, title: string) {
  const address = safeUrl(value);
  if (!address.startsWith('https:')) return '';
  const url = new URL(address);
  let embed = '';
  if (['youtube.com', 'www.youtube.com', 'youtu.be', 'www.youtube-nocookie.com'].includes(url.hostname)) {
    const id = url.hostname === 'youtu.be' ? url.pathname.slice(1) : url.searchParams.get('v') || url.pathname.split('/').at(-1);
    if (id && /^[A-Za-z0-9_-]{11}$/.test(id)) embed = 'https://www.youtube-nocookie.com/embed/' + id;
  }
  if (['vimeo.com', 'player.vimeo.com'].includes(url.hostname)) {
    const id = url.pathname.split('/').at(-1);
    if (id && /^\d+$/.test(id)) embed = 'https://player.vimeo.com/video/' + id;
  }
  if (embed) return '<iframe src="' + embed + '" title="' + title + '" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>';
  if (/\.mp4$/i.test(url.pathname)) return '<video src="' + escapeHtml(address) + '" aria-label="' + title + '" controls preload="metadata"></video>';
  return '';
}

function chart(block: Block) {
  const items = (block.items ?? []).filter(({ value }) => typeof value === 'number' && Number.isFinite(value) && value >= 0);
  const max = Math.max(1, ...items.map(({ value }) => value!));
  const unit = block.unit ? ' ' + escapeHtml(block.unit) : '';
  return '<table class="block-chart"><thead><tr><th scope="col">名稱</th><th scope="col">數值' + unit + '</th></tr></thead><tbody>' +
    items.map(({ label, value }) => '<tr><th scope="row">' + escapeHtml(label) + '</th><td><div class="block-bar" aria-hidden="true" style="--bar:' + (value! / max * 100) + '%"></div><span>' + value + '</span></td></tr>').join('') + '</tbody></table>';
}

function renderBlock(block: Block, context: Context) {
  const title = escapeHtml(block.title);
  const heading = title ? '<h2>' + title + '</h2>' : '';
  const text = escapeHtml(block.text);
  const paragraph = text ? '<p class="block-text">' + text + '</p>' : '';
  switch (block.type) {
    case 'text': return heading + paragraph;
    case 'quote': return '<blockquote>' + paragraph + (block.credit ? '<cite>' + escapeHtml(block.credit) + '</cite>' : '') + '</blockquote>';
    case 'image': {
      const size = choice(block.size, ['large', 'medium', 'small']);
      const ratio = choice(block.ratio, ['equal', 'image-wide', 'text-wide']);
      return heading + '<figure class="block-image size-' + size + ' ratio-' + ratio + (text ? ' with-caption' : '') + '">' + image(block.image, block.alt, context) + (text ? '<figcaption>' + paragraph + '</figcaption>' : '') + '</figure>';
    }
    case 'gallery': return heading + '<div class="block-gallery">' + (block.items ?? []).map((item) => image(item.image, item.alt, context)).join('') + '</div>';
    case 'video': {
      const source = /\.mp4(?:[?#].*)?$/i.test(block.file ?? '') ? media(block.file, context) : '';
      const label = title || '影片';
      return heading + (source
        ? '<video src="' + source + '" aria-label="' + label + '" controls preload="metadata"></video>'
        : video(block.url, label));
    }
    case 'chart': return heading + chart(block);
    case 'table': return heading + '<div class="block-scroll"><table><thead><tr>' +
      (block.columns ?? []).map((column) => '<th scope="col">' + escapeHtml(column) + '</th>').join('') +
      '</tr></thead><tbody>' + (block.rows ?? []).map(({ cells }) => '<tr>' + (cells ?? []).map((cell) => '<td>' + escapeHtml(cell) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
    case 'metric': return heading + '<strong class="block-value">' + escapeHtml(block.value) + '</strong>' + paragraph;
    case 'timeline': return heading + '<ol class="block-timeline">' + (block.items ?? []).map(({ date, title }) => '<li><time>' + escapeHtml(date) + '</time> ' + escapeHtml(title) + '</li>').join('') + '</ol>';
    case 'code': return heading + '<pre><code>' + text + '</code></pre>';
    case 'formula': return heading + '<p class="block-formula">' + text + '</p>';
    case 'pdf':
    case 'attachment': {
      const source = media(block.file, context);
      return source ? '<a class="block-download" href="' + source + '"' + (block.type === 'attachment' ? ' download' : '') + '>' + (title || (block.type === 'pdf' ? '開啟 PDF' : '下載附件')) + ' ↗</a>' : '';
    }
    case 'divider': return '<hr>';
    case 'space': return '<div aria-hidden="true" class="block-space space-' + choice(block.size, ['medium', 'small', 'large']) + '"></div>';
    case 'works': return (heading || '<h2>最新作品</h2>') + (context.works?.length ? '<ul class="block-works">' + context.works.map((work) => '<li><a href="' + escapeHtml(work.href) + '">' + escapeHtml(work.title) + '</a></li>').join('') + '</ul>' : '<p>尚無公開作品。</p>');
    default: return '';
  }
}

export function renderBlocks(blocks: Block[] = [], context: Context) {
  return blocks.filter(({ visible }) => visible !== false).map((block) => {
    const content = renderBlock(block, context);
    if (!content) return '';
    const desktop = choice(block.desktop, ['full', 'half', 'third']);
    const mobile = choice(block.mobile, ['full', 'half']);
    const align = choice(block.align, ['start', 'center', 'end']);
    const tone = choice(block.tone, ['plain', 'neutral', 'brand']);
    return '<section class="content-block desk-' + desktop + ' mob-' + mobile + ' align-' + align + ' tone-' + tone + '">' + content + '</section>';
  }).join('');
}
