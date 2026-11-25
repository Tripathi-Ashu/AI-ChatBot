import { useEffect, useRef, useState } from 'react';
import { askScout } from '../../services/scoutApi';
import ChatHeader from './ChatHeader';
import ChatInput from './ChatInput';
import ChatLauncher from './ChatLauncher';
import ChatMessages from './ChatMessages';
import './ScoutWidget.css';

export default function ScoutWidget({ pageContext = {} }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState({});

  const scrollRef = useRef(null);
  const inputRef = useRef(null);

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

    if (!question || isLoading) return;

    const nextMessages = [
      ...messages,
      {
        id: Date.now(),
        role: 'user',
        content: question,
      },
    ];

    setMessages(nextMessages);
    setInput('');
    setIsLoading(true);

    try {
      const result = await askScout({
        message: question,
        history: nextMessages,
        pageContext,
      });

      setMessages((current) => [
        ...current,
        {
          id: Date.now() + 1,
          role: 'assistant',
          content: result.answer,
          sources: result.sources || [],
          relatedQuestions: result.relatedQuestions || [],
          code: result.code || null,
          fullPageUrl: result.fullPageUrl || null,
        },
      ]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          id: Date.now() + 1,
          role: 'assistant',
          content:
            error.message ||
            'Sorry, I could not get an answer. Please try again.',
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const resetChat = () => {
    setMessages([]);
    setFeedback({});
    setInput('');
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
          <ChatHeader
            isExpanded={isExpanded}
            onReset={resetChat}
            onToggleExpand={() => setIsExpanded((expanded) => !expanded)}
            onClose={() => setIsOpen(false)}
          />

          <main className="scout-conversation" ref={scrollRef}>
            <ChatMessages
              messages={messages}
              isLoading={isLoading}
              feedback={feedback}
              onFeedback={(messageId, value) =>
                setFeedback((current) => ({
                  ...current,
                  [messageId]: value,
                }))
              }
              onCopy={copyText}
              onSendMessage={handleSendMessage}
            />
          </main>

          <ChatInput
            inputRef={inputRef}
            value={input}
            isLoading={isLoading}
            onChange={setInput}
            onSendMessage={handleSendMessage}
          />
        </section>
      )}
    </>
  );
}
