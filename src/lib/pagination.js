export function paginate(items, page, pageSize) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(Math.max(1, page), totalPages);
  const start = (current - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    page: current,
    totalPages,
    from: items.length === 0 ? 0 : start + 1,
    to: Math.min(start + pageSize, items.length),
  };
}

/** Page buttons such as [1, '…', 4, 5, 6, '…', 60]. */
export function pageList(page, totalPages) {
  const wanted = [1, page - 1, page, page + 1, totalPages];
  const pages = [...new Set(wanted)]
    .filter((p) => p >= 1 && p <= totalPages)
    .sort((a, b) => a - b);
  const list = [];
  pages.forEach((p, i) => {
    const gap = p - (pages[i - 1] ?? 0);
    if (gap === 2) list.push(p - 1);
    else if (gap > 2) list.push('…');
    list.push(p);
  });
  return list;
}
