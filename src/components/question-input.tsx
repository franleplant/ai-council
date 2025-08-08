"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Send } from "lucide-react";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

interface QuestionInputProps {
  onSubmit: (question: string) => void;
  isLoading?: boolean;
  disabled?: boolean;
}

export function QuestionInput({ onSubmit, isLoading = false, disabled = false }: QuestionInputProps) {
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
    <Card className="p-4">
      <div className="space-y-4">
        <div>
          <label htmlFor="question" className="text-sm font-medium mb-2 block">
            Ask the Council
          </label>
          <Textarea
            id="question"
            placeholder="Enter your question here... The council will provide analytical, creative, and practical perspectives, then the mediator will synthesize their responses."
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            rows={4}
            className="resize-none"
          />
        </div>
        
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            Press Cmd+Enter (Mac) or Ctrl+Enter (Windows) to submit
          </p>
          <Button
            onClick={handleSubmit}
            disabled={!question.trim() || isLoading || disabled}
            className="min-w-[120px]"
          >
            {isLoading ? (
              <>
                <LoadingSpinner size="sm" className="mr-2" />
                Consulting...
              </>
            ) : (
              <>
                <Send className="h-4 w-4 mr-2" />
                Ask Council
              </>
            )}
          </Button>
        </div>
      </div>
    </Card>
  );
}