import {
  tokenizeTagScript,
  type TagScriptTokenKind
} from '@tag-vault/tagscript';

const TOKEN_CLASSES: Record<TagScriptTokenKind, string> = {
  text: '',
  brace: 'text-code-red',
  punct: 'text-code-blue',
  block: 'text-code-green',
  control: 'text-code-yellow',
  param: 'text-code-mauve',
  compare: 'text-code-pink',
  math: 'text-code-maroon',
  separator: 'text-code-peach',
  literal: 'text-code-sky'
};

export default function TagScriptCode({ source }: { source: string }) {
  return (
    <code>
      {tokenizeTagScript(source).map((token, i) =>
        token.kind === 'text' ? (
          token.text
        ) : (
          <span key={i} className={TOKEN_CLASSES[token.kind]}>
            {token.text}
          </span>
        )
      )}
    </code>
  );
}
