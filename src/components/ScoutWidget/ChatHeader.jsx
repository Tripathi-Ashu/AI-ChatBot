import Icon from './Icon';
import ScoutAvatar from './ScoutAvatar';

export default function ChatHeader({
  isExpanded,
  isHistoryOpen,
  isLoading,
  onToggleHistory,
  onToggleExpand,
  onClose,
}) {
  return (
    <header className="scout-header">
      <div className="scout-brand">
        <ScoutAvatar />
        <span>
          <strong>Scout</strong>
          <small>Docs Assistant</small>
        </span>
      </div>

      <div className="scout-header-actions">
        <button
          title={isHistoryOpen ? 'Back to conversation' : 'Chat history'}
          aria-label={isHistoryOpen ? 'Back to conversation' : 'Chat history'}
          onClick={onToggleHistory}
          disabled={isLoading}
        >
          <Icon name="history" />
        </button>
        <button
          title={isExpanded ? 'Restore' : 'Expand'}
          aria-label="Expand or restore chat"
          onClick={onToggleExpand}
        >
          <Icon name="expand" />
        </button>
        <button title="Close" aria-label="Close chat" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
    </header>
  );
}
