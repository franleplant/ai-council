"use client";

import { useCouncilMemberStream, useMediatorQuery } from "./use-council";

export interface Props {
  question: string;
}

export default function useCouncilStreaming({ question }: Props) {
  const mediatorMutation = useMediatorQuery();
  
  const enabled = !!question;

  const analyticalStream = useCouncilMemberStream({ member: 'analytical', question, enabled });
  const creativeStream = useCouncilMemberStream({ member: 'creative', question, enabled });
  const practicalStream = useCouncilMemberStream({ member: 'practical', question, enabled });

  const areAllComplete = analyticalStream.isSuccess && creativeStream.isSuccess && practicalStream.isSuccess;
  const isLoading = analyticalStream.isLoading || creativeStream.isLoading || practicalStream.isLoading;
  const hasError = analyticalStream.isError || creativeStream.isError || practicalStream.isError;
  
  return {
    isLoading,
    hasError,
    areAllComplete,
    mediatorMutation,
    queries: {
      analytical: analyticalStream,
      creative: creativeStream,
      practical: practicalStream,
    }
  };
}