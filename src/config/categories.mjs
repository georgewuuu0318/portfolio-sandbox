export function categoryConflicts(categories, references) {
  const available = new Set(categories);
  return references.filter(({ category }) => typeof category === 'string' && category && !available.has(category));
}

export function categoryError(conflicts) {
  return '有作品仍使用被移除或改名的分類。請先在「作品」重新指派或清空分類：' +
    conflicts.map(({ title, category }) => '「' + title + '」（' + category + '）').join('、');
}
