"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send } from "lucide-react";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

export interface Props {
  onSubmit: (question: string) => void;
  isLoading?: boolean;
  disabled?: boolean;
}

export default function QuestionInput({ onSubmit, isLoading = false, disabled = false }: Props) {
  const [question, setQuestion] = useState("");

  const handleSubmit = () => {
    if (question.trim() && !isLoading && !disabled) {
      onSubmit(question.trim());
      setQuestion("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="flex items-end gap-2 p-3 border rounded-lg bg-background shadow-sm">
      <Textarea
        placeholder="Ask the council a question..."
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        rows={2}
        className="resize-none border-0 shadow-none focus-visible:ring-0 p-2 min-h-[36px] max-h-[120px] text-sm"
        style={{ 
          scrollbarWidth: 'thin',
          scrollbarColor: 'rgba(155, 155, 155, 0.5) transparent' 
        }}
      />
      <Button
        onClick={handleSubmit}
        disabled={!question.trim() || isLoading || disabled}
        size="sm"
        className="h-8 w-8 p-0 flex-shrink-0"
      >
        {isLoading ? (
          <LoadingSpinner size="sm" />
        ) : (
          <Send className="h-3 w-3" />
        )}
      </Button>
    </div>
  );
}