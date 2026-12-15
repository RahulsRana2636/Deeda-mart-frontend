'use client';

import React from 'react';
import Link from 'next/link';

interface SafeMarkdownRendererProps {
  content: string;
}

function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\[([^\]]+)\]\(([^)]+)\))/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      tokens.push(text.slice(lastIdx, match.index));
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push(
        <strong key={`b-${keyIdx++}`} className="font-semibold text-slate-900">
          {raw.slice(2, -2)}
        </strong>,
      );
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push(
        <code
          key={`c-${keyIdx++}`}
          className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 text-xs font-mono"
        >
          {raw.slice(1, -1)}
        </code>,
      );
    } else if (match[2] && match[3]) {
      const label = match[2];
      const href = match[3].trim();
      const isSafe = /^https?:\/\//i.test(href) || href.startsWith('/');
      if (isSafe) {
        if (href.startsWith('/')) {
          tokens.push(
            <Link
              key={`l-${keyIdx++}`}
              href={href}
              className="text-indigo-600 hover:text-indigo-700 underline font-medium"
            >
              {label}
            </Link>,
          );
        } else {
          tokens.push(
            <a
              key={`a-${keyIdx++}`}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-600 hover:text-indigo-700 underline font-medium"
            >
              {label}
            </a>,
          );
        }
      } else {
        tokens.push(label);
      }
    }
    lastIdx = match.index + raw.length;
  }

  if (lastIdx < text.length) {
    tokens.push(text.slice(lastIdx));
  }
  return tokens;
}

export const SafeMarkdownRenderer: React.FC<SafeMarkdownRendererProps> = ({ content }) => {
  const lines = (content || '').replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (trimmed === '---' || trimmed === '***') {
      blocks.push(<hr key={`hr-${i}`} className="my-6 border-slate-200" />);
      i += 1;
      continue;
    }

    if (trimmed.startsWith('### ')) {
      blocks.push(
        <h3 key={`h3-${i}`} className="text-base font-bold text-slate-900 mt-5 mb-2">
          {renderInline(trimmed.slice(4))}
        </h3>,
      );
      i += 1;
      continue;
    }

    if (trimmed.startsWith('## ')) {
      blocks.push(
        <h2
          key={`h2-${i}`}
          className="text-lg font-extrabold text-slate-900 mt-6 mb-2.5 pb-1.5 border-b border-slate-100"
        >
          {renderInline(trimmed.slice(3))}
        </h2>,
      );
      i += 1;
      continue;
    }

    if (trimmed.startsWith('# ')) {
      blocks.push(
        <h1 key={`h1-${i}`} className="text-2xl font-extrabold text-slate-900 mb-3">
          {renderInline(trimmed.slice(2))}
        </h1>,
      );
      i += 1;
      continue;
    }

    if (trimmed.startsWith('> ')) {
      blocks.push(
        <blockquote
          key={`bq-${i}`}
          className="border-l-4 border-indigo-400 bg-indigo-50/50 pl-4 py-2 pr-3 rounded-r-lg text-sm text-slate-700 italic my-3"
        >
          {renderInline(trimmed.slice(2))}
        </blockquote>,
      );
      i += 1;
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="list-disc pl-5 space-y-1.5 text-sm text-slate-700 my-3">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="list-decimal pl-5 space-y-1.5 text-sm text-slate-700 my-3">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,3}\s|>|\s*[-*]\s|\s*\d+\.\s|---$|\*\*\*$)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push(
      <p key={`p-${i}`} className="text-sm text-slate-700 leading-relaxed my-2.5">
        {renderInline(paraLines.join(' '))}
      </p>,
    );
  }

  return <div className="space-y-1">{blocks}</div>;
};
