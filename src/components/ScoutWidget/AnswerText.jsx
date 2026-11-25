export default function AnswerText({ text }) {
  const lines = String(text || '').split('\n');

  return (
    <div className="scout-answer-text">
      {lines.map((line, index) => {
        const parts = line.split(/(\*\*.*?\*\*)/g);
        const content = parts.map((part, partIndex) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={partIndex}>{part.slice(2, -2)}</strong>
          ) : (
            part
          )
        );

        if (!line.trim()) {
          return <div className="scout-line-space" key={index} />;
        }

        return <p key={index}>{content}</p>;
      })}
    </div>
  );
}
