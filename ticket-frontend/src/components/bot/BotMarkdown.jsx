import { Fragment } from 'react'
import { dedupeCitations, parseBlocks, parseInline } from './botFormat'

// Renders the bot's markdown as React elements only, so answer text can never
// inject HTML. Citations that match a source become small buttons.
function renderTokens(tokens, citations, onCite) {
  return tokens.map((token, index) => {
    switch (token.type) {
      case 'strong':
        return <strong key={index}>{renderTokens(token.children, citations, onCite)}</strong>
      case 'em':
        return <em key={index}>{renderTokens(token.children, citations, onCite)}</em>
      case 'code':
        return <code key={index} className="bot-md__code">{token.text}</code>
      case 'cite':
        return <Citations key={index} numbers={token.numbers} citations={citations} onCite={onCite} />
      default:
        return <Fragment key={index}>{token.text}</Fragment>
    }
  })
}

function Inline({ text, citations, onCite }) {
  return renderTokens(parseInline(text), citations, onCite)
}

function Citations({ numbers, citations, onCite }) {
  if (!numbers.every((number) => citations?.has(number))) {
    return `[${numbers.join(', ')}]`
  }
  return numbers.map((number) => (
    <button
      key={number}
      type="button"
      className="bot-cite"
      onClick={() => onCite?.(number)}
      title={`Xem nguồn ${number}`}
      aria-label={`Xem nguồn ${number}`}
    >
      {number}
    </button>
  ))
}

export function BotMarkdown({ text, citations, onCite }) {
  const blocks = parseBlocks(dedupeCitations(text))
  const inline = (value) => <Inline text={value} citations={citations} onCite={onCite} />

  return (
    <div className="bot-md">
      {blocks.map((block, index) => {
        if (block.type === 'h') {
          return <p key={index} className="bot-md__heading">{inline(block.text)}</p>
        }
        if (block.type === 'ul' || block.type === 'ol') {
          const List = block.type
          return (
            <List key={index} className="bot-md__list" start={block.type === 'ol' && block.start !== 1 ? block.start : undefined}>
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex} className={item.depth > 0 ? 'is-nested' : undefined}>
                  {inline(item.text)}
                </li>
              ))}
            </List>
          )
        }
        if (block.type === 'table') {
          return (
            <div key={index} className="bot-md__table-wrap">
              <table className="bot-md__table">
                <thead>
                  <tr>{block.head.map((cell, cellIndex) => <th key={cellIndex}>{inline(cell)}</th>)}</tr>
                </thead>
                <tbody>
                  {block.rows.map((row, rowIndex) => (
                    <tr key={rowIndex}>
                      {row.map((cell, cellIndex) => <td key={cellIndex}>{inline(cell)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
        return (
          <p key={index} className="bot-md__p">
            {block.lines.map((line, lineIndex) => (
              <Fragment key={lineIndex}>
                {lineIndex > 0 && <br />}
                {inline(line)}
              </Fragment>
            ))}
          </p>
        )
      })}
    </div>
  )
}
