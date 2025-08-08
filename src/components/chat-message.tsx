"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import MarkdownRenderer from "@/components/markdown-renderer";
import { Brain, Lightbulb, Wrench, Scale, User, ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChatMessage } from "@/types";
import type { CouncilMember } from "@/lib/config";

export interface Props {
  message: ChatMessage;
  onToggleCollapse?: (messageId: string) => void;
}

const memberConfig = {
  analytical: {
    title: "Analytical Reasoner",
    icon: Brain,
    color: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
    avatarColor: "bg-blue-500",
    fallback: "AR",
  },
  creative: {
    title: "Creative Synthesizer", 
    icon: Lightbulb,
    color: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
    avatarColor: "bg-purple-500",
    fallback: "CS",
  },
  practical: {
    title: "Practical Problem Solver",
    icon: Wrench,
    color: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200", 
    avatarColor: "bg-green-500",
    fallback: "PS",
  },
} as const;

export default function ChatMessage({ message, onToggleCollapse }: Props) {
  const [localCollapsed, setLocalCollapsed] = useState(message.isCollapsed ?? false);

  const handleToggleCollapse = () => {
    const newCollapsed = !localCollapsed;
    setLocalCollapsed(newCollapsed);
    onToggleCollapse?.(message.id);
  };

  // User question message
  if (message.type === 'user-question') {
    return (
      <div className="flex gap-3 mb-6">
        <Avatar className="bg-slate-600">
          <AvatarFallback className="text-white font-semibold">
            <User className="h-4 w-4" />
          </AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className="font-medium">You</span>
            <Badge variant="outline" className="text-xs">
              {message.timestamp.toLocaleTimeString()}
            </Badge>
          </div>
          <div className="bg-muted/50 p-3 rounded-lg">
            <MarkdownRenderer content={message.content} />
          </div>
        </div>
      </div>
    );
  }

  // Mediator response message
  if (message.type === 'mediator-response') {
    return (
      <div className="flex gap-3 mb-6">
        <Avatar className="bg-amber-500">
          <AvatarFallback className="text-white font-semibold">
            <Scale className="h-4 w-4" />
          </AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className="font-medium flex items-center gap-2">
              <Scale className="h-4 w-4" />
              Mediator
            </span>
            <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200">
              Final Response
            </Badge>
            <Badge variant="outline" className="text-xs">
              {message.timestamp.toLocaleTimeString()}
            </Badge>
          </div>
          <Card className="border-amber-200 dark:border-amber-800 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950 dark:to-orange-950">
            <CardContent className="p-4">
              {message.isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <LoadingSpinner size="md" />
                  <span className="ml-2 text-sm text-muted-foreground">
                    Mediating council responses...
                  </span>
                </div>
              ) : message.error ? (
                <div className="text-red-600 text-sm p-4 bg-red-50 dark:bg-red-950 rounded-md">
                  <strong>Error:</strong> {message.error}
                </div>
              ) : (
                <MarkdownRenderer content={message.content} />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Council member response message
  if (message.type === 'council-response' && message.member) {
    const config = memberConfig[message.member as CouncilMember];
    const Icon = config.icon;

    return (
      <div className="flex gap-3 mb-4">
        <Avatar className={config.avatarColor}>
          <AvatarFallback className="text-white font-semibold text-xs">
            {config.fallback}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleToggleCollapse}
              className="p-0 h-auto font-medium hover:bg-transparent"
            >
              {localCollapsed ? (
                <ChevronRight className="h-4 w-4 mr-1" />
              ) : (
                <ChevronDown className="h-4 w-4 mr-1" />
              )}
              <Icon className="h-4 w-4 mr-1" />
              {config.title}
            </Button>
            <Badge variant="secondary" className={cn("text-xs", config.color)}>
              {message.member}
            </Badge>
            <Badge variant="outline" className="text-xs">
              {message.timestamp.toLocaleTimeString()}
            </Badge>
          </div>
          
          {!localCollapsed && (
            <Card className="ml-5">
              <CardContent className="p-4">
                {message.isLoading ? (
                  <div className="flex items-center justify-center py-6">
                    <LoadingSpinner size="sm" />
                    <span className="ml-2 text-sm text-muted-foreground">
                      Thinking...
                    </span>
                  </div>
                ) : message.error ? (
                  <div className="text-red-600 text-sm p-3 bg-red-50 dark:bg-red-950 rounded-md">
                    <strong>Error:</strong> {message.error}
                  </div>
                ) : (
                  <MarkdownRenderer content={message.content} />
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    );
  }

  return null;
}