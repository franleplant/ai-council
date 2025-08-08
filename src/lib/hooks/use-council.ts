"use client";

import { useMutation } from "@tanstack/react-query";
import type { CouncilResponse } from "@/types";

interface CouncilApiResponse {
  success: boolean;
  councilResponses: CouncilResponse[];
  error?: string;
  details?: string;
}

interface MediatorApiResponse {
  success: boolean;
  mediatorResponse: {
    content: string;
    timestamp: string;
  };
  error?: string;
  details?: string;
}

async function askCouncil(question: string): Promise<CouncilResponse[]> {
  const response = await fetch("/api/council", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ question }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
  }

  const data: CouncilApiResponse = await response.json();
  
  if (!data.success) {
    throw new Error(data.error || "Failed to get council responses");
  }

  return data.councilResponses;
}

async function askMediator(question: string, councilResponses: CouncilResponse[]): Promise<{
  content: string;
  timestamp: Date;
}> {
  const response = await fetch("/api/mediator", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ question, councilResponses }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
  }

  const data: MediatorApiResponse = await response.json();
  
  if (!data.success) {
    throw new Error(data.error || "Failed to get mediator response");
  }

  return {
    content: data.mediatorResponse.content,
    timestamp: new Date(data.mediatorResponse.timestamp),
  };
}

export function useCouncilQuery() {
  return useMutation({
    mutationFn: askCouncil,
    onError: (error) => {
      console.error("Council query error:", error);
    },
  });
}

export function useMediatorQuery() {
  return useMutation({
    mutationFn: ({ question, councilResponses }: { question: string; councilResponses: CouncilResponse[] }) => 
      askMediator(question, councilResponses),
    onError: (error) => {
      console.error("Mediator query error:", error);
    },
  });
}