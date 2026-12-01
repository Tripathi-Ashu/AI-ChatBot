import { useEffect, useRef, useState } from 'react';
import { askScout } from '../../services/scoutApi';
import ChatHeader from './ChatHeader';
import ChatHistory from './ChatHistory';
import ChatInput from './ChatInput';
import ChatLauncher from './ChatLauncher';
import ChatMessages from './ChatMessages';
import Icon from './Icon';
import ScoutAvatar from './ScoutAvatar';

const HISTORY_STORAGE_KEY = 'scout-chat-history';

function readChatHistory() {
  try {
    const savedHistory = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!savedHistory) return [];

    const parsedHistory = JSON.parse(savedHistory);
    return Array.isArray(parsedHistory)
      ? parsedHistory.filter(
          (conversation) =>
            conversation &&
            typeof conversation.id === 'string' &&
            typeof conversation.title === 'string' &&
            Array.isArray(conversation.messages) &&
            typeof conversation.createdAt === 'string' &&
            typeof conversation.updatedAt === 'string' &&
            !Number.isNaN(Date.parse(conversation.updatedAt)),
        )
      : [];
  } catch (error) {
    console.error('Failed to load chat history:', error);
    return [];
  }
}

export default function ScoutWidget({ pageContext = {} }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSidebarSearchOpen, setIsSidebarSearchOpen] = useState(false);
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [messages, setMessages] = useState([]);
  const [conversations, setConversations] = useState(readChatHistory);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isViewingHistoryConversation, setIsViewingHistoryConversation] =
    useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState({});
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const activeConversationTitle =
    conversations.find(
      (conversation) => conversation.id === activeConversationId,
    )?.title || 'New chat';

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(conversations));
    } catch (error) {
      console.error('Failed to save chat history:', error);
    }
  }, [conversations]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  const handleSendMessage = async (rawText) => {
    const question = rawText.trim();

    if (
      !question ||
      isLoading ||
      isHistoryOpen ||
      isViewingHistoryConversation
    ) {
      return;
    }

    const conversationId =
      activeConversationId ||
      `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const timestamp = new Date().toISOString();
    setShowSuggestions(false);

    const nextMessages = [
      ...messages,
      {
        id: Date.now(),
        role: 'user',
        content: question,
        createdAt: timestamp,
      },
    ];

    setActiveConversationId(conversationId);
    setMessages(nextMessages);
    setInput('');
    setIsLoading(true);
    setConversations((current) => {
      const existing = current.find(
        (conversation) => conversation.id === conversationId,
      );

      if (existing) {
        return current.map((conversation) =>
          conversation.id === conversationId
            ? {
                ...conversation,
                messages: [
                  ...conversation.messages,
                  nextMessages[nextMessages.length - 1],
                ],
                updatedAt: timestamp,
              }
            : conversation,
        );
      }

      return [
        {
          id: conversationId,
          title: question,
          messages: nextMessages,
          createdAt: timestamp,
          updatedAt: timestamp,
        },
        ...current,
      ];
    });

    try {
      const result = await askScout({
        message: question,
        history: nextMessages,
        pageContext,
      });

      const assistantMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        content: result.answer,
        sources: result.sources || [],
        relatedQuestions: result.relatedQuestions || [],
        code: result.code || null,
        fullPageUrl: result.fullPageUrl || null,
        createdAt: new Date().toISOString(),
      };
      setMessages((current) => [...current, assistantMessage]);
      setConversations((current) =>
        current.map((conversation) =>
          conversation.id === conversationId
            ? {
                ...conversation,
                messages: [...conversation.messages, assistantMessage],
                updatedAt: assistantMessage.createdAt,
              }
            : conversation,
        ),
      );
    } catch (error) {
      const errorMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        content:
          error.message ||
          'Sorry, I could not get an answer. Please try again.',
        isError: true,
        createdAt: new Date().toISOString(),
      };
      setMessages((current) => [...current, errorMessage]);
      setConversations((current) =>
        current.map((conversation) =>
          conversation.id === conversationId
            ? {
                ...conversation,
                messages: [...conversation.messages, errorMessage],
                updatedAt: errorMessage.createdAt,
              }
            : conversation,
        ),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const resetChat = () => {
    setMessages([]);
    setActiveConversationId(null);
    setIsHistoryOpen(false);
    setIsViewingHistoryConversation(false);
    setIsMobileSidebarOpen(false);
    setFeedback({});
    setInput('');
    setShowSuggestions(true);
  };

  const clearHistory = () => {
    if (
      !window.confirm(
        'Clear all saved conversations? This cannot be undone.',
      )
    ) {
      return;
    }

    setConversations([]);
    setMessages([]);
    setActiveConversationId(null);
    setIsViewingHistoryConversation(false);
    setFeedback({});
    setInput('');
    setShowSuggestions(true);
  };

  const deleteActiveConversation = () => {
    if (!activeConversationId) return;
    if (!window.confirm('Delete this conversation? This cannot be undone.')) {
      return;
    }

    setConversations((current) =>
      current.filter(
        (conversation) => conversation.id !== activeConversationId,
      ),
    );
    setMessages([]);
    setActiveConversationId(null);
    setIsViewingHistoryConversation(false);
    setIsHistoryOpen(true);
    setFeedback({});
    setInput('');
    setShowSuggestions(true);
  };

  const openConversation = (conversation) => {
    setMessages(conversation.messages);
    setActiveConversationId(conversation.id);
    setIsHistoryOpen(false);
    setIsViewingHistoryConversation(false);
    setIsMobileSidebarOpen(false);
    setFeedback({});
    setShowSuggestions(false);
  };

  const deleteConversation = (conversation) => {
    setDeleteTarget(conversation);
  };

  const confirmDeleteConversation = () => {
    if (!deleteTarget) return;
    setConversations((current) =>
      current.filter((item) => item.id !== deleteTarget.id),
    );
    setDeleteTarget(null);
  };

  const renameConversation = (conversation, nextTitle) => {
    if (!nextTitle || nextTitle === conversation.title) return;

    setConversations((current) =>
      current.map((item) =>
        item.id === conversation.id
          ? { ...item, title: nextTitle, updatedAt: new Date().toISOString() }
          : item,
      ),
    );
  };

  const openChat = () => {
    setIsOpen(true);
  };

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch (error) {
      console.error('Clipboard error:', error);
    }
  };

  return (
    <>
      {!isOpen && (
        <ChatLauncher onOpen={openChat} />
      )}

      {isOpen && (
        <section
          className={`scout-panel ${
            isExpanded ? 'scout-panel-expanded' : ''
          }`}
          aria-label="Scout docs assistant"
        >
          {deleteTarget && (
            <div
              className="scout-delete-overlay"
              role="presentation"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                  setDeleteTarget(null);
                }
              }}
            >
              <div
                className="scout-delete-dialog"
                role="dialog"
                aria-modal="true"
                aria-labelledby="scout-delete-title"
              >
                <h2 id="scout-delete-title">Delete conversation?</h2>
                <p>This action cannot be undone.</p>
                <div className="scout-delete-actions">
                  <button
                    type="button"
                    className="scout-delete-cancel"
                    onClick={() => setDeleteTarget(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="scout-delete-confirm"
                    onClick={confirmDeleteConversation}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          )}
          <ChatHeader
            isExpanded={isExpanded}
            isSidebarOpen={isMobileSidebarOpen}
            onNewChat={resetChat}
            onToggleSidebar={() =>
              setIsMobileSidebarOpen((open) => !open)
            }
            onToggleExpand={() => {
              setIsExpanded((expanded) => !expanded);
              setIsMobileSidebarOpen(false);
            }}
            onClose={() => setIsOpen(false)}
          />

          {isExpanded && (
            <>
              {isMobileSidebarOpen && (
                <button
                  type="button"
                  className="scout-mobile-sidebar-backdrop"
                  aria-label="Close chat history"
                  onClick={() => setIsMobileSidebarOpen(false)}
                />
              )}
              <aside
                className={`scout-expanded-sidebar ${
                  isMobileSidebarOpen ? 'scout-expanded-sidebar-open' : ''
                }`}
                aria-label="Chat history"
              >
              <div className="scout-expanded-sidebar-brand">
                <div className="scout-expanded-sidebar-identity">
                  <ScoutAvatar />
                  <span>
                    <strong>Scout</strong>
                    <small>Docs Assistant</small>
                  </span>
                </div>
                <button
                  type="button"
                  className="scout-expanded-sidebar-search"
                  data-tooltip={
                    isSidebarSearchOpen
                      ? 'Close conversation search'
                      : 'Search conversations'
                  }
                  aria-label={
                    isSidebarSearchOpen
                      ? 'Close conversation search'
                      : 'Search conversations'
                  }
                  aria-expanded={isSidebarSearchOpen}
                  onClick={() => {
                    if (isSidebarSearchOpen) setSidebarSearch('');
                    setIsSidebarSearchOpen(!isSidebarSearchOpen);
                  }}
                >
                  <Icon name="search" size={18} />
                </button>
              </div>
              <button
                type="button"
                className="scout-expanded-new-chat"
                onClick={resetChat}
              >
                <Icon name="edit" size={16} />
                <span>New chat</span>
              </button>
              <ChatHistory
                conversations={conversations}
                onSelectConversation={openConversation}
                onClearHistory={clearHistory}
                onDeleteConversation={deleteConversation}
                onRenameConversation={renameConversation}
                showSidebarSearch
                isSidebarSearchOpen={isSidebarSearchOpen}
                sidebarSearch={sidebarSearch}
                onSidebarSearchChange={setSidebarSearch}
              />
              </aside>
            </>
          )}

          <main className="scout-conversation" ref={scrollRef}>
            {isExpanded && (
              <div className="scout-expanded-conversation-header">
                <h1>{activeConversationTitle}</h1>
                <div className="scout-expanded-conversation-actions">
                  <button
                    type="button"
                    data-tooltip="Restore"
                    aria-label="Restore chat"
                    onClick={() => setIsExpanded(false)}
                  >
                    <Icon name="restore" />
                  </button>
                  <button
                    type="button"
                    data-tooltip="Close"
                    aria-label="Close chat"
                    onClick={() => setIsOpen(false)}
                  >
                    <Icon name="close" />
                  </button>
                </div>
              </div>
            )}
            {isHistoryOpen && !isExpanded ? (
              <ChatHistory
                conversations={conversations}
                onSelectConversation={openConversation}
                onClearHistory={clearHistory}
                onDeleteConversation={deleteConversation}
                onRenameConversation={renameConversation}
              />
            ) : (
              <ChatMessages
                messages={messages}
                isLoading={isLoading}
                isReadOnly={isViewingHistoryConversation}
                feedback={feedback}
                onFeedback={(messageId, value) =>
                  setFeedback((current) => ({
                    ...current,
                    [messageId]: value,
                  }))
                }
                onCopy={copyText}
                onSendMessage={handleSendMessage}
                showSuggestions={showSuggestions}
              />
            )}
          </main>

          {isHistoryOpen && !isExpanded ? (
            <footer className="scout-history-footer">
              <button type="button" onClick={resetChat}>
                <Icon name="edit" size={16} />
                New conversation
              </button>
            </footer>
          ) : isViewingHistoryConversation ? (
            <footer className="scout-readonly-footer">
              <span>Previous conversation (read-only)</span>
              <button
                type="button"
                onClick={deleteActiveConversation}
                className="scout-readonly-icon-button scout-readonly-delete"
                title="Delete conversation"
                aria-label="Delete this conversation"
              >
                <Icon name="trash" size={14} />
              </button>
            </footer>
          ) : (
            <ChatInput
              inputRef={inputRef}
              value={input}
              isLoading={isLoading}
              onChange={setInput}
              onSendMessage={handleSendMessage}
            />
          )}
        </section>
      )}
    </>
  );
}
