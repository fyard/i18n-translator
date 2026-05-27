import { useState, useRef } from 'react';

interface TextPreviewProps {
  sourceText: string;
  translatedText?: string;
  label: string;
}

const POPOVER_W = 500;
const POPOVER_MAX_H = 420;
const GAP = 8;
const MIN_H = 120;

function renderMarkdown(text: string): string {
  if (!text) return '';
  let html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
  html = html.replace(/`(.+?)`/g, '<code>$1</code>');
  html = html.replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank">$1</a>');
  html = html.replace(/\n/g, '<br/>');
  return html;
}

export default function TextPreview({ sourceText, translatedText, label }: TextPreviewProps) {
  const [show, setShow] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0, placeBelow: true, maxH: POPOVER_MAX_H });
  const triggerRef = useRef<HTMLSpanElement>(null);

  const handleMouseEnter = () => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;

      // Pick side: prefer below if it fits POPOVER_MAX_H, else above if it fits, else the larger side
      let placeBelow: boolean;
      if (spaceBelow >= POPOVER_MAX_H) {
        placeBelow = true;
      } else if (spaceAbove >= POPOVER_MAX_H) {
        placeBelow = false;
      } else {
        placeBelow = spaceBelow >= spaceAbove;
      }

      // Clamp popover height to available space on the chosen side
      const avail = (placeBelow ? spaceBelow : spaceAbove) - GAP - 12;
      const maxH = Math.min(POPOVER_MAX_H, Math.max(MIN_H, avail));

      setPos({
        x: Math.max(GAP, Math.min(rect.left, window.innerWidth - POPOVER_W - GAP)),
        y: placeBelow
          ? rect.bottom + GAP
          : window.innerHeight - rect.top + GAP,
        placeBelow,
        maxH,
      });
    }
    setShow(true);
  };

  return (
    <>
      <span
        ref={triggerRef}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={() => setShow(false)}
        className="text-sm text-primary font-mono"
        style={{
          cursor: 'pointer',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          maxWidth: 200,
          display: 'inline-block',
          borderBottom: '1px dashed var(--border)',
        }}
      >
        {label}
      </span>

      {show && (
        <div
          onMouseEnter={() => setShow(true)}
          onMouseLeave={() => setShow(false)}
          style={{
            position: 'fixed',
            left: pos.x,
            [pos.placeBelow ? 'top' : 'bottom']: pos.y,
            zIndex: 10000,
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-lg)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.15), 0 2px 8px rgba(0,0,0,0.08)',
            padding: 'var(--space-lg)',
            width: POPOVER_W,
            maxHeight: pos.maxH,
            overflow: 'auto',
            pointerEvents: 'auto',
          }}
        >
          <div style={{ marginBottom: 'var(--space-md)', paddingBottom: 'var(--space-md)', borderBottom: '1px solid var(--border-light)' }}>
            <div className="text-xs text-tertiary" style={{ fontWeight: 600, marginBottom: 'var(--space-sm)' }}>原文</div>
            <div
              className="text-base text-primary"
              style={{ lineHeight: 1.7, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
              dangerouslySetInnerHTML={{ __html: renderMarkdown(sourceText) }}
            />
          </div>
          {translatedText ? (
            <div>
              <div className="text-xs text-tertiary" style={{ fontWeight: 600, marginBottom: 'var(--space-sm)' }}>翻译</div>
              <div
                className="text-base"
                style={{ color: 'var(--success)', lineHeight: 1.7, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
                dangerouslySetInnerHTML={{ __html: renderMarkdown(translatedText) }}
              />
            </div>
          ) : (
            <div className="text-sm text-tertiary">尚未翻译</div>
          )}
        </div>
      )}
    </>
  );
}
