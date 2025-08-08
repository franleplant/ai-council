"use client";

import { useState } from "react";
import { QuestionInput } from "@/components/question-input";
import { CouncilMemberCard } from "@/components/council-member-card";
import { MediatorCard } from "@/components/mediator-card";
import { useCouncilQuery, useMediatorQuery } from "@/lib/hooks/use-council";
import type { CouncilSession, CouncilResponse } from "@/types";
import type { CouncilMember } from "@/lib/config";

export function CouncilChat() {
  const [currentSession, setCurrentSession] = useState<CouncilSession | null>(null);
  const [sessionHistory, setSessionHistory] = useState<CouncilSession[]>([]);

  const councilMutation = useCouncilQuery();
  const mediatorMutation = useMediatorQuery();

  const handleQuestionSubmit = async (question: string) => {
    // Create new session
    const newSession: CouncilSession = {
      id: Date.now().toString(),
      question,
      councilResponses: [],
      timestamp: new Date(),
      status: 'council-responding',
    };

    setCurrentSession(newSession);

    try {
      // Get council responses
      const councilResponses = await councilMutation.mutateAsync(question);
      
      const updatedSession: CouncilSession = {
        ...newSession,
        councilResponses: councilResponses.map(response => ({
          ...response,
          timestamp: new Date(response.timestamp),
        })),
        status: 'mediating',
      };

      setCurrentSession(updatedSession);

      // Get mediator response
      const mediatorResponse = await mediatorMutation.mutateAsync({
        question,
        councilResponses,
      });

      const finalSession: CouncilSession = {
        ...updatedSession,
        mediatorResponse: {
          content: mediatorResponse.content,
          timestamp: mediatorResponse.timestamp,
        },
        status: 'completed',
      };

      setCurrentSession(finalSession);
      setSessionHistory(prev => [finalSession, ...prev]);

    } catch (error) {
      console.error("Session error:", error);
      setCurrentSession(prev => prev ? {
        ...prev,
        status: 'error',
      } : null);
    }
  };

  const isLoading = currentSession?.status === 'council-responding' || currentSession?.status === 'mediating';

  // Create display responses for each council member
  const getCouncilMemberResponse = (member: CouncilMember): CouncilResponse | undefined => {
    if (!currentSession) return undefined;

    if (currentSession.status === 'council-responding') {
      return {
        member,
        content: '',
        timestamp: new Date(),
        isLoading: true,
      };
    }

    return currentSession.councilResponses.find(r => r.member === member);
  };

  const getMediatorResponse = () => {
    if (!currentSession) return undefined;

    if (currentSession.status === 'mediating') {
      return {
        content: '',
        timestamp: new Date(),
        isLoading: true,
      };
    }

    return currentSession.mediatorResponse;
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Council AI</h1>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Get comprehensive perspectives from three AI council members - analytical, creative, and practical - 
          synthesized by a mediator into balanced recommendations.
        </p>
      </div>

      {/* Question Input */}
      <QuestionInput
        onSubmit={handleQuestionSubmit}
        isLoading={isLoading}
        disabled={isLoading}
      />

      {/* Current Question */}
      {currentSession && (
        <div className="bg-muted/50 p-4 rounded-lg">
          <h3 className="font-medium text-sm text-muted-foreground mb-2">Current Question:</h3>
          <p className="text-sm">{currentSession.question}</p>
        </div>
      )}

      {/* Council Members */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <CouncilMemberCard
          member="analytical"
          response={getCouncilMemberResponse('analytical')}
        />
        <CouncilMemberCard
          member="creative"
          response={getCouncilMemberResponse('creative')}
        />
        <CouncilMemberCard
          member="practical"
          response={getCouncilMemberResponse('practical')}
        />
      </div>

      {/* Mediator */}
      {currentSession && (
        <div className="mt-8">
          <MediatorCard response={getMediatorResponse()} />
        </div>
      )}

      {/* Session History */}
      {sessionHistory.length > 0 && (
        <div className="mt-12 space-y-6">
          <h2 className="text-2xl font-semibold">Previous Sessions</h2>
          {sessionHistory.slice(0, 3).map((session) => (
            <div key={session.id} className="border rounded-lg p-6 space-y-4">
              <div className="bg-muted/50 p-4 rounded-lg">
                <h3 className="font-medium text-sm text-muted-foreground mb-2">Question:</h3>
                <p className="text-sm">{session.question}</p>
                <p className="text-xs text-muted-foreground mt-2">
                  {session.timestamp.toLocaleString()}
                </p>
              </div>
              
              {session.mediatorResponse && (
                <div className="bg-amber-50 p-4 rounded-lg">
                  <h3 className="font-medium text-sm text-amber-800 mb-2">Mediated Response:</h3>
                  <div className="text-sm text-amber-900 whitespace-pre-wrap">
                    {session.mediatorResponse.content}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}