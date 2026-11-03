// Nothing here yet. One heading, one sentence of why it is useful, and the next
// step as a button. tone: 'white' (default) | 'purple' | 'lime' | 'grey'.
//   action / secondary: { label, href } or { label, onClick }
//   compact: a smaller version for inside a card
//   level: heading level, 2 by default

import './ui.css';

function Action({ item, quiet }) {
  if (!item) return null;
  const cls = `ui-btn${quiet ? ' ui-btn-quiet' : ''}`;
  return item.href
    ? <a className={cls} href={item.href}>{item.label}</a>
    : <button type="button" className={cls} onClick={item.onClick}>{item.label}</button>;
}

export default function EmptyState({ title, children, action, secondary, tone = 'white', mark, compact = false, level = 2 }) {
  const H = `h${level}`;
  const toneClass = tone === 'white' ? '' : ` ui-empty-${tone}`;
  return (
    <div className={`ui-empty${toneClass}${compact ? ' ui-empty-compact' : ''}`}>
      {mark && !compact && <span className="ui-empty-mark" aria-hidden="true">{mark}</span>}
      <H>{title}</H>
      {children && <p>{children}</p>}
      {(action || secondary) && (
        <div className="ui-empty-actions">
          <Action item={action} />
          <Action item={secondary} quiet />
        </div>
      )}
    </div>
  );
}
