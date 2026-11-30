import { useEffect, useRef, useState } from 'react';
import { askScout } from '../../services/scoutApi';
import ChatHeader from './ChatHeader';
import ChatHistory from './ChatHistory';
import ChatInput from './ChatInput';
import ChatLauncher from './ChatLauncher';
import ChatMessages from './ChatMessages';
import Icon from './Icon';
import './ScoutWidget.css';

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
  const [messages, setMessages] = useState([]);
  const [conversations, setConversations] = useState(readChatHistory);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isViewingHistoryConversation, setIsViewingHistoryConversation] =
    useState(false);
  const [isHistoryConversation, setIsHistoryConversation] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState({});
  const [conversationBeforeHistory, setConversationBeforeHistory] =
    useState(null);
  const [showSuggestions, setShowSuggestions] = useState(true);

  const scrollRef = useRef(null);
  const inputRef = useRef(null);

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
    setIsHistoryConversation(false);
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
    setIsHistoryConversation(false);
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
    setIsHistoryConversation(false);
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
    setIsHistoryConversation(true);
    setFeedback({});
    setShowSuggestions(false);
  };

  const deleteConversation = (conversation) => {
    if (!window.confirm('Delete this conversation? This cannot be undone.')) {
      return;
    }

    setConversations((current) =>
      current.filter((item) => item.id !== conversation.id),
    );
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

  const toggleHistory = () => {
    setConversationBeforeHistory({
      messages,
      activeConversationId,
      input,
      feedback,
      isViewingHistoryConversation,
      showSuggestions,
    });
    setIsHistoryOpen(true);
    setIsViewingHistoryConversation(false);
    setIsHistoryConversation(false);
    setFeedback({});
  };

  const backToHistory = () => {
    setIsHistoryOpen(true);
    setIsViewingHistoryConversation(false);
    setIsHistoryConversation(false);
    setFeedback({});
  };

  const backFromHistoryToLatest = () => {
    if (conversationBeforeHistory) {
      setMessages(conversationBeforeHistory.messages);
      setActiveConversationId(conversationBeforeHistory.activeConversationId);
      setInput(conversationBeforeHistory.input);
      setFeedback(conversationBeforeHistory.feedback);
      setShowSuggestions(conversationBeforeHistory.showSuggestions);
      setIsViewingHistoryConversation(
        conversationBeforeHistory.isViewingHistoryConversation,
      );
      setIsHistoryConversation(false);
      setIsHistoryOpen(false);
      setConversationBeforeHistory(null);
      return;
    }

    resetChat();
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
          <ChatHeader
            isExpanded={isExpanded}
            isHistoryOpen={isHistoryOpen}
            isLoading={isLoading}
            onBack={isHistoryConversation ? backToHistory : null}
            onBackToLatest={
              isHistoryOpen && !isHistoryConversation
                ? backFromHistoryToLatest
                : null
            }
            onToggleHistory={toggleHistory}
            onToggleExpand={() => setIsExpanded((expanded) => !expanded)}
            onClose={() => setIsOpen(false)}
          />

          <main className="scout-conversation" ref={scrollRef}>
            {isHistoryOpen ? (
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

          {isHistoryOpen ? (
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
