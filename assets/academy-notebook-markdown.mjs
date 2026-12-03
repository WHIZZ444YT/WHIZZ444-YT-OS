export function noteLink(value) {
  if (typeof value !== 'string' || /[\u0000-\u0020\\]/.test(value)) return null;
  if (/^\/(?!\/)/.test(value)) return value;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

function formatInline(target, line) {
  const tokens = /\[([^\]\r\n]+)\]\(([^)\r\n]+)\)|\*\*([^*]+)\*\*|`([^`]+)`/g;
  let cursor = 0;
  for (const match of line.matchAll(tokens)) {
    target.append(line.slice(cursor, match.index));
    const [, label, raw, strong, code] = match;
    const href = label && noteLink(raw);
    if (label && !href) target.append(match[0]);
    else {
      const node = document.createElement(label ? 'a' : strong ? 'strong' : 'code');
      node.textContent = label || strong || code;
      if (href) node.href = href;
      target.append(node);
    }
    cursor = match.index + match[0].length;
  }
  target.append(line.slice(cursor));
}

export function renderNoteMarkdown(target, source) {
  const fragment = document.createDocumentFragment();
  let list;
  for (const line of source.split(/\r?\n/)) {
    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    const item = /^(?:([-*])|(\d+)\.)\s+(.+)$/.exec(line);
    if (item) {
      const tag = item[2] ? 'ol' : 'ul';
      if (list?.localName !== tag) {
        list = document.createElement(tag);
        if (item[2]) list.start = Number(item[2]);
        fragment.append(list);
      }
      const li = document.createElement('li');
      const checklist = /^\[([ xX])\]\s+(.*)$/.exec(item[3]);
      if (checklist) {
        const check = document.createElement('input');
        check.type = 'checkbox';
        check.disabled = true;
        check.checked = checklist[1] !== ' ';
        check.setAttribute('aria-label', check.checked ? 'Completed' : 'Incomplete');
        li.append(check, ' ');
      }
      formatInline(li, checklist ? checklist[2] : item[3]);
      list.append(li);
    } else {
      list = null;
      if (!line.trim()) continue;
      const node = document.createElement(heading ? 'h' + (heading[1].length + 3) : 'p');
      formatInline(node, heading ? heading[2] : line);
      fragment.append(node);
    }
  }
  target.replaceChildren(fragment);
}
