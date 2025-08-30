import React from "react";
import PromptSuggestionButton from "./PromptSuggestionButton";
import { text } from "stream/consumers";

const PromptSuggestionsRow = ({ onPromptClick }) => {
  const prompts = [
    "Who is head of racing for Aston Martin?",
    "Who is the highest paid F1 driver?",
    "Who will be the newest F1 driver for Ferrari?",
    "Who is the current Formula One World Driver's Champion?",
  ];
  return (
    <div className="prompt-suggestions-row">
      {prompts.map((prompt, index) => (
        <PromptSuggestionButton
          key={`suggestion-${index}`}
          text={prompt}
          onClick={() => onPromptClick(prompt)}
        />
      ))}
    </div>
  );
};

export default PromptSuggestionsRow;
