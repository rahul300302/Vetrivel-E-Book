import styles from './product-description.module.css';

type ListItem = { marker: string; text: string };
type Block = { lines: string[] } | { items: ListItem[] };

const listLine = /^([•◦▪‣–—*+-]|\d+[.)]|(?:\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?)(?:\u200D\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?)*)[ \t]+(.+)$/u;

export default function ProductDescription({ text }: { text: string }) {
  const lines = text.trim().split(/\r\n?|\n/);
  const firstLine = lines[0].trim();
  const opening = lines.length > 1 && firstLine.length <= 80 && !listLine.test(firstLine) ? firstLine : '';
  const blocks = formatBlocks(opening ? lines.slice(1) : lines);

  return <div className={styles.description}>
    {opening && <p className={styles.opening}>{formatBold(opening)}</p>}
    {blocks.map((block, index) => 'items' in block
      ? <ul key={index} className={styles.list} role="list">
          {block.items.map(({ marker, text }, itemIndex) => <li key={itemIndex}>
            <span className={styles.marker} aria-hidden={/^\d/.test(marker) ? undefined : true}>{marker}</span>
            <span>{formatBold(text)}</span>
          </li>)}
        </ul>
      : <p key={index}>{formatBold(block.lines.join('\n'))}</p>
    )}
  </div>;
}

function formatBlocks(lines: string[]) {
  const blocks: Block[] = [];
  let block: Block | undefined;

  for (const line of lines) {
    if (!line.trim()) {
      block = undefined;
      continue;
    }

    const listItem = line.trimStart().match(listLine);
    if (listItem) {
      if (!block || !('items' in block)) {
        block = { items: [] };
        blocks.push(block);
      }
      block.items.push({ marker: listItem[1], text: listItem[2] });
    } else {
      if (!block || !('lines' in block)) {
        block = { lines: [] };
        blocks.push(block);
      }
      block.lines.push(line);
    }
  }

  return blocks;
}

function formatBold(text: string) {
  // Only explicit bold markers become elements. React escapes every other character.
  const parts = [];
  const bold = /\*\*([^*\n]+)\*\*|<(strong|b)>([^<>\n]+)<\/\2>/gi;
  let position = 0;
  for (const match of text.matchAll(bold)) {
    parts.push(text.slice(position, match.index));
    parts.push(<strong key={match.index}>{match[1] ?? match[3]}</strong>);
    position = match.index + match[0].length;
  }
  parts.push(text.slice(position));
  return parts;
}