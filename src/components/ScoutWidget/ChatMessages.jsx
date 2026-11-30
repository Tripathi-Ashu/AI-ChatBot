import Icon from './Icon';
import LoadingIndicator from './LoadingIndicator';
import Chatbot from '../Response/chatbot';

const SUGGESTIONS = [
  'How do I create a saved search?',
  'Can I get email alerts for a saved search?',
  'What NAICS filters can I save?',
];

function WelcomeMessage({ onSendMessage, showSuggestions }) {
  return (
    <div className="scout-empty-state">
      <div className="scout-intro">
        Hi! I’m Scout. Ask me anything about the GovCon360 docs — setup, API
        reference, billing or troubleshooting.
      </div>
      {showSuggestions && (
        <>
          <div className="scout-eyebrow">SUGGESTED FOR THIS PAGE</div>
          <div className="scout-suggestions">
            {SUGGESTIONS.map((question) => (
              <button key={question} onClick={() => onSendMessage(question)}>
                {question}
                <Icon name="arrow" size={16} />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function ChatMessage({ message, ...props }) {
  if (message.role === 'user') {
    return (
      <div className="scout-user-row">
        <div className="scout-user-bubble">{message.content}</div>
      </div>
    );
  }

  return (
    <Chatbot
      message={message}
      showRelatedQuestions={props.showSuggestions}
      {...props}
    />
  );
}

export default function ChatMessages({
  messages,
  isLoading,
  feedback,
  onFeedback,
  onCopy,
  onSendMessage,
  isReadOnly = false,
  showSuggestions = true,
}) {
  if (messages.length === 0) {
    return (
      <WelcomeMessage
        onSendMessage={onSendMessage}
        showSuggestions={showSuggestions}
      />
    );
  }

  return (
    <div className="scout-message-list">
      {messages.map((message) => (
        <ChatMessage
          key={message.id}
          message={message}
          feedback={feedback}
          onFeedback={onFeedback}
          onCopy={onCopy}
          onSendMessage={onSendMessage}
          isReadOnly={isReadOnly}
          showSuggestions={showSuggestions}
        />
      ))}
      {isLoading && <LoadingIndicator />}
    </div>
  );
}
