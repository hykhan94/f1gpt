"use client";

import Image from "next/image";
import f1GPTLogo from "./assets/f1.png";
import { useChat } from "ai/react";
import type { Message } from "ai";
import PromptSuggestionsRow from "./components/PromptSuggestionsRow";

import { ReactNode, useEffect } from "react"; // Added for explicit type annotation
import { Bubble } from "./components/Bubble";
import { LoadingBubble } from "./components/LoadingBubble";

const Home = () => {
  const {
    append,
    isLoading,
    messages,
    input,
    handleInputChange,
    handleSubmit,
    error,
  } = useChat({
    api: "/api/chat", // Explicitly set the API endpoint
    onError: (error) => {
      console.error("Chat error:", error);
    },
    onFinish: (message) => {
      console.log("Message finished:", message);
    },
  });

  useEffect(() => {
    console.log("Messages updated:", messages);
    console.log("Is loading:", isLoading);
    console.log("Error:", error);
  }, [messages, isLoading, error]);

  const noMessages = !messages || messages.length === 0;
  const handlePrompt = (promptText: string) => {
    console.log("Handling prompt:", promptText);
    const msg: Message = {
      id: crypto.randomUUID(),
      content: promptText,
      role: "user",
    };
    append(msg);
  };

  return (
    <main>
      <Image src={f1GPTLogo} alt="F1GPT" width={250} priority />
      <section className={noMessages ? "empty" : "populated"}>
        {noMessages ? (
          <>
            <p className="starter-text">
              The Ultimate place for Formula One super fans! Ask F1GPT anything
              about the fantastic topic of F1 racing and it will come back with
              the most up-to-date answers. We hope you enjoy
            </p>
            <br />
            <PromptSuggestionsRow onPromptClick={handlePrompt} />
          </>
        ) : (
          <div>
            {" "}
            {/* Wrap in div to ensure consistent ReactNode type */}
            {messages.map((message, index) => (
              <Bubble key={`message-${index}`} message={message} />
            ))}
            {isLoading && <LoadingBubble />}
          </div>
        )}
      </section>
      <form onSubmit={handleSubmit}>
        <input
          className="question-box"
          value={input}
          onChange={handleInputChange}
          placeholder="Ask me something..."
          disabled={isLoading}
        />
        <input type="submit" value="Send" aria-label="Send message" />
      </form>
    </main>
  );
};

export default Home;
