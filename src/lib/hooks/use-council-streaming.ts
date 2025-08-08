"use client";

import { useCouncilMemberStream, useMediatorQuery } from "./use-council";
import type { CouncilResponse } from "@/types";

export interface Props {
  question: string;
  councilResponses?: Array<CouncilResponse>;
}

export default function useCouncilStreaming({ question, councilResponses = [] }: Props) {
  const enabled = !!question;

  const analyticalStream = useCouncilMemberStream({ member: 'analytical', question, enabled });
  const creativeStream = useCouncilMemberStream({ member: 'creative', question, enabled });
  const practicalStream = useCouncilMemberStream({ member: 'practical', question, enabled });

  const areAllComplete = analyticalStream.isSuccess && creativeStream.isSuccess && practicalStream.isSuccess;
  const councilIsLoading = analyticalStream.isLoading || creativeStream.isLoading || practicalStream.isLoading;
  const councilHasError = analyticalStream.isError || creativeStream.isError || practicalStream.isError;

  // Mediator query - enabled when council is complete and we have responses
  const mediatorStream = useMediatorQuery({
    question,
    councilResponses,
    enabled: areAllComplete && councilResponses.length === 3,
  });

  const isLoading = councilIsLoading || mediatorStream.isLoading;
  const hasError = councilHasError || mediatorStream.isError;
  
  return {
    isLoading,
    hasError,
    areAllComplete,
    councilIsLoading,
    mediatorStream,
    queries: {
      analytical: analyticalStream,
      creative: creativeStream,
      practical: practicalStream,
    }
  };
}