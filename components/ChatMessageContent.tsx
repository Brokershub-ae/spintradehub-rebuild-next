import { Fragment } from 'react';

function InlineMarkdown({ text }: { text: string }) {
  return <>{text.split(/(\*\*.*?\*\*|\[.*?\]\(.*?\))/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>;
    const link = part.match(/^\[(.*?)\]\((.*?)\)$/);
    if (link) return <a key={index} href={link[2]}>{link[1]}</a>;
    return <Fragment key={index}>{part}</Fragment>;
  })}</>;
}

export default function ChatMessageContent({ text }: { text: string }) {
  const lines = text.split('\n');
  const nodes = [];
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index].trim();
    if (!line) {
      nodes.push(<div key={`space-${index}`} className="chatSpacer" />);
      continue;
    }
    if (/^#{1,3}\s/.test(line)) {
      const level = line.match(/^#+/)![0].length;
      const content = line.replace(/^#{1,3}\s/, '');
      nodes.push(level === 1
        ? <h2 key={index}><InlineMarkdown text={content} /></h2>
        : <h3 key={index}><InlineMarkdown text={content} /></h3>);
      continue;
    }
    if (line.includes('|') && lines[index + 1]?.includes('---')) {
      const headers = line.split('|').map(value => value.trim()).filter(Boolean);
      const rows = [];
      index += 2;
      while (index < lines.length && lines[index].includes('|')) {
        rows.push(lines[index].split('|').map(value => value.trim()).filter(Boolean));
        index++;
      }
      index--;
      nodes.push(
        <div key={`table-${index}`} className="chatTableWrap">
          <table><thead><tr>{headers.map((header, headerIndex) => <th key={headerIndex}><InlineMarkdown text={header} /></th>)}</tr></thead>
            <tbody>{rows.map((row, rowIndex) => <tr key={rowIndex}>{headers.map((_, cellIndex) => <td key={cellIndex}><InlineMarkdown text={row[cellIndex] || ''} /></td>)}</tr>)}</tbody>
          </table>
        </div>
      );
      continue;
    }
    if (/^(?:•|-)\s+/.test(line)) {
      nodes.push(<p key={index} className="chatBullet"><span aria-hidden="true">•</span><span><InlineMarkdown text={line.replace(/^(?:•|-)\s+/, '')} /></span></p>);
      continue;
    }
    nodes.push(<p key={index}><InlineMarkdown text={line} /></p>);
  }
  return <div className="chatMessageContent">{nodes}</div>;
}
