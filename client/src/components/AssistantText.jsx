import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

// react-markdown builds React elements and ignores raw HTML, so AI output cannot
// inject markup. Images are dropped too, so a reply can't make the browser load
// an arbitrary URL.
const components = {
  a: ({ node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
};

export default function AssistantText({ text }) {
  return (
    <div className="markdown">
      <Markdown remarkPlugins={[remarkGfm]} disallowedElements={['img']} components={components}>
        {text}
      </Markdown>
    </div>
  );
}
