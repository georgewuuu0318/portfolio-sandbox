import site from '../config/site.json';

type Options = Record<string, unknown>;

function field(label: string, name: string, widget = 'string', extra: Options = {}) {
  return { label, name, widget, ...extra };
}

const optional = { required: false };
const list = (label: string, name: string, fields: Options[]) =>
  field(label, name, 'list', { ...optional, fields });
const labels: Record<string, string> = {
  full: '全寬', half: '半寬', third: '三分之一',
  start: '靠前', center: '置中', end: '靠後',
  plain: '一般', neutral: '中性色', brand: '品牌色',
  small: '小', medium: '中', large: '大',
  equal: '各半', 'image-wide': '圖片較寬', 'text-wide': '文字較寬',
  system: '跟隨系統', light: '淺色', dark: '深色', serif: '襯線', mono: '等寬',
  home: '首頁', about: '關於我', works: '作品與成果', journal: '探索與紀錄', cv: '個人履歷',
};
const select = (label: string, name: string, options: string[], defaultValue?: string) =>
  field(label, name, 'select', { ...optional, options: options.map((value) => ({ label: labels[value] ?? value, value })), default: defaultValue });
const values = (label: string, name: string) => field(label, name, 'list', optional);
const image = () => field('圖片', 'image', 'image');
const alt = () => field('替代文字', 'alt');
const visible = field('顯示', 'visible', 'boolean', { required: false, default: true });
const heading = field('標題', 'title', 'string', optional);
const text = field('文字', 'text', 'text');
const desktop = select('桌面版區塊寬度', 'desktop', ['full', 'half', 'third'], 'full');
const mobile = select('手機版區塊寬度', 'mobile', ['full', 'half'], 'full');
const layout = [
  visible, desktop, mobile,
  select('對齊', 'align', ['start', 'center', 'end'], 'start'),
  select('背景', 'tone', ['plain', 'neutral', 'brand'], 'plain'),
];
const imageSizing = [
  select('圖片顯示大小', 'size', ['small', 'medium', 'large'], 'large'),
  select('圖文比例', 'ratio', ['equal', 'image-wide', 'text-wide'], 'equal'),
];

const type = (label: string, name: string, fields: Options[]) =>
  field(label, name, 'object', { fields: [...fields, ...layout] });
const blocks = field('內容區塊', 'blocks', 'list', {
  ...optional,
  types: [
    type('文字', 'text', [heading, text]),
    type('引用', 'quote', [text, field('來源', 'credit', 'string', optional)]),
    type('圖片或圖文', 'image', [heading, image(), alt(), field('說明', 'text', 'text', optional), ...imageSizing]),
    type('相簿', 'gallery', [heading, list('圖片', 'items', [image(), alt()])]),
    type('影片', 'video', [heading,
      field('YouTube、Vimeo 或 MP4 網址', 'url', 'string', optional),
      field('上傳 MP4', 'file', 'file', { ...optional, hint: '可上傳 MP4 或填寫網址。若兩者都有，使用上傳的影片。' }),
    ]),
    type('長條圖與數據表', 'chart', [heading, field('單位', 'unit', 'string', optional), list('數據', 'items', [field('名稱', 'label'), field('數值', 'value', 'number', { value_type: 'float', min: 0 })])]),
    type('表格', 'table', [heading, values('欄名', 'columns'), list('列資料', 'rows', [values('一列的各格文字', 'cells')])]),
    type('數據卡片', 'metric', [heading, field('數值與單位', 'value'), field('說明', 'text', 'text', optional)]),
    type('時間軸', 'timeline', [heading, list('事件', 'items', [field('日期', 'date'), field('事件', 'title')])]),
    type('程式碼', 'code', [heading, field('程式碼', 'text', 'text')]),
    type('數學公式', 'formula', [heading, field('公式（Unicode），例如 E = mc²', 'text', 'text')]),
    type('PDF 文件', 'pdf', [heading, field('PDF', 'file', 'file')]),
    type('附件下載', 'attachment', [heading, field('附件', 'file', 'file')]),
    type('分隔線', 'divider', []),
    type('留白', 'space', [select('高度', 'size', ['small', 'medium', 'large'], 'medium')]),
    type('最新作品', 'works', [heading]),
  ],
});

const commonContent = [
  field('標題', 'title'),
  field('摘要', 'description', 'text', optional),
  field('公開顯示', 'published', 'boolean', { default: false }),
  blocks,
  field('補充內文', 'body', 'markdown', optional),
];

function collection(name: string, label: string, extras: Options[] = []) {
  return {
    name, label, folder: 'content/' + name, create: true, delete: true,
    extension: 'md', format: 'frontmatter', slug: '{{slug}}',
    fields: [...commonContent.slice(0, 3), ...extras, ...commonContent.slice(3)],
  };
}

const builtins = ['home', 'about', 'works', 'journal', 'cv'];
export const config = {
  locale: 'zh_Hant',
  backend: { name: 'proxy', proxy_url: 'http://127.0.0.1:8081/api/v1' },
  media_folder: 'content/media',
  public_folder: '/images',
  collections: [
    collection('pages', '自訂頁面'),
    collection('works', '作品', [
      field('日期（YYYY-MM-DD）', 'date', 'string', optional),
      field('封面', 'cover', 'image', optional),
      field('封面替代文字', 'coverAlt', 'string', optional),
      field('置頂', 'pinned', 'boolean', { default: false }),
      select('分類', 'category', site.categories),
      values('標籤', 'tags'),
    ]),
    collection('journal', '文章', [field('日期（YYYY-MM-DD）', 'date', 'string', optional), values('標籤', 'tags')]),
    {
      name: 'settings', label: '網站設定', files: [
        { name: 'site', label: '首頁、導覽與個人資料', file: 'src/config/site.json', format: 'json', fields: [
          field('網站名稱', 'name'), field('個人身分', 'role'), field('網站簡介', 'description', 'text'),
          list('導覽項目', 'navigation', [
            select('內建頁面', 'id', builtins),
            field('自訂頁面', 'page', 'relation', { ...optional, collection: 'pages', value_field: '{{slug}}', search_fields: ['title'], display_fields: ['title'] }), field('名稱', 'label'),
            field('英文名稱', 'english', 'string', optional), field('頁面摘要', 'description', 'string', optional),
          ]),
          list('首頁卡片', 'home', [select('連結頁面', 'type', builtins.slice(1)), field('標題', 'title'), field('英文名稱', 'label'), visible]),
          field('首頁內容區塊', 'homeBlocks', 'list', { ...optional, types: blocks.types }),
          values('作品分類', 'categories'),
          field('個人資料', 'profile', 'object', { fields: [
            list('個人介紹段落', 'sections', [field('標題', 'title'), text]),
            values('專業興趣', 'interests'),
            list('里程碑', 'milestones', [field('時間', 'date'), field('事件', 'title')]),
            list('公開連結', 'links', [field('名稱', 'label'), field('網址', 'url')]),
          ] }),
          field('履歷', 'cv', 'object', { fields: [
            list('履歷區段', 'sections', [
              field('區段名稱', 'title'), list('經歷', 'entries', [
                field('名稱', 'name'), field('時間', 'date', 'string', optional), field('說明', 'description', 'text', optional),
              ]),
            ]),
            field('履歷 PDF', 'pdf', 'file', optional),
          ] }),
        ] },
        { name: 'appearance', label: '色彩及字體', file: 'src/config/appearance.json', format: 'json', fields: [
          select('字體', 'font', ['system', 'serif', 'mono'], 'system'),
          select('首頁初始主題', 'defaultTheme', ['system', 'light', 'dark'], 'system'),
          ...['light', 'dark'].map((mode) => field(mode === 'light' ? '淺色設定' : '深色設定', mode, 'object', { fields: [
            field('頁面背景', 'background', 'color'),
            field('卡片背景', 'surface', 'color'),
            field('主要文字', 'text', 'color'),
            field('次要文字', 'muted', 'color'),
            field('品牌色', 'brand', 'color'),
          ] })),
        ] },
      ],
    },
  ],
};
