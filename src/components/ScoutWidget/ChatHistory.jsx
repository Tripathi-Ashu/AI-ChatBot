import { useState } from 'react';
import Icon from './Icon';

function getHistoryGroup(updatedAt, today, lastWeek) {
  const date = new Date(updatedAt);
  date.setHours(0, 0, 0, 0);

  if (date >= today) return 'Today';
  if (date >= lastWeek) return 'Last 7 days';
  return 'Older';
}

function formatUpdatedAt(value) {
  return new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function ChatHistory({
  conversations,
  onSelectConversation,
  onClearHistory,
}) {
  const [search, setSearch] = useState('');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const lastWeek = new Date(today);
  lastWeek.setDate(lastWeek.getDate() - 7);
  const normalizedSearch = search.trim().toLowerCase();
  const filteredConversations = conversations
    .filter((conversation) => {
      if (!normalizedSearch) return true;
      return (
        conversation.title.toLowerCase().includes(normalizedSearch) ||
        conversation.messages.some(
          (message) =>
            message &&
            typeof message.content === 'string' &&
            message.content.toLowerCase().includes(normalizedSearch),
        )
      );
    })
    .sort(
      (first, second) =>
        new Date(second.updatedAt).getTime() -
        new Date(first.updatedAt).getTime(),
    );
  const groups = ['Today', 'Last 7 days', 'Older'].map((title) => ({
    title,
    conversations: filteredConversations.filter(
      (conversation) =>
        getHistoryGroup(conversation.updatedAt, today, lastWeek) === title,
    ),
  }));

  return (
    <section className="scout-history" aria-label="Chat history">
      <label className="scout-history-search">
        <Icon name="search" size={16} />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search conversations"
          aria-label="Search conversations"
        />
      </label>

      {filteredConversations.length === 0 ? (
        <p className="scout-history-empty">
          {conversations.length === 0
            ? 'No previous conversations yet.'
            : 'No conversations match your search.'}
        </p>
      ) : (
        <>
          <div className="scout-history-groups">
            {groups.map(
              (group) =>
                group.conversations.length > 0 && (
                  <section key={group.title} aria-label={group.title}>
                    <h2 className="scout-history-group-title">{group.title}</h2>
                    <ul className="scout-history-list">
                      {group.conversations.map((conversation) => (
                        <li key={conversation.id}>
                          <button
                            type="button"
                            className="scout-history-item"
                            onClick={() => onSelectConversation(conversation)}
                          >
                            <span>
                              <span className="scout-history-title">
                                {conversation.title}
                              </span>
                              <time dateTime={conversation.updatedAt}>
                                {formatUpdatedAt(conversation.updatedAt)}
                              </time>
                            </span>
                            <Icon name="chevron" size={18} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ),
            )}
          </div>
        </>
      )}
      {conversations.length > 0 && (
        <button
          type="button"
          className="scout-history-clear"
          onClick={onClearHistory}
        >
          Clear history
        </button>
      )}
    </section>
  );
}
