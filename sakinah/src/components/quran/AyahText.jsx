import { useMemo, useRef } from 'react';

/**
 * The verse text with saved highlights drawn over it.
 *
 * A highlight is a character range in the canonical Uthmani string, so it is
 * rendered by splitting the text rather than by geometry: it cannot drift when
 * the font size changes or the layout mirrors for English.
 */
function segments(text, highlights) {
  if (!highlights.length) return [{ text, highlight: null }];
  const parts = [];
  let cursor = 0;
  for (const highlight of highlights) {
    const start = Math.max(cursor, highlight.start);
    const end = Math.min(text.length, highlight.end);
    if (end <= start) continue;
    if (start > cursor) parts.push({ text: text.slice(cursor, start), highlight: null });
    parts.push({ text: text.slice(start, end), highlight });
    cursor = end;
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor), highlight: null });
  return parts;
}

export function AyahText({ text, highlights = [], onSelect, className, style, onHighlightClick }) {
  const ref = useRef(null);
  const parts = useMemo(() => segments(text, highlights), [text, highlights]);

  /** Character offsets of the current selection inside this verse. */
  const handlePointerUp = () => {
    if (!onSelect) return;
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);
    const node = ref.current;
    if (!node || !node.contains(range.startContainer) || !node.contains(range.endContainer)) return;

    const prefix = document.createRange();
    prefix.selectNodeContents(node);
    prefix.setEnd(range.startContainer, range.startOffset);
    const start = prefix.toString().length;
    const end = start + range.toString().length;
    if (end > start) onSelect(start, end);
  };

  return (
    <p ref={ref} className={className} style={style} onPointerUp={handlePointerUp} lang="ar" dir="rtl">
      {parts.map((part, index) =>
        part.highlight ? (
          <mark
            key={`${part.highlight.id}-${index}`}
            className={`hl hl-${part.highlight.colour}`}
            title={part.highlight.note || undefined}
            onClick={() => onHighlightClick?.(part.highlight)}
          >
            {part.text}
          </mark>
        ) : (
          <span key={`plain-${index}`}>{part.text}</span>
        ),
      )}
    </p>
  );
}
