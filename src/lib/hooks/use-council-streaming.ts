"use client";

import { useCouncilMemberStream } from "./use-council";

export interface Props {
  question: string;
}

export default function useCouncilStreaming({ question }: Props) {
  const enabled = !!question;

  const analyticalStream = useCouncilMemberStream({ member: 'analytical', question, enabled });
  const creativeStream = useCouncilMemberStream({ member: 'creative', question, enabled });
  const practicalStream = useCouncilMemberStream({ member: 'practical', question, enabled });

  const areAllComplete = analyticalStream.isSuccess && creativeStream.isSuccess && practicalStream.isSuccess;
  
  return {
    areAllComplete,
    queries: {
      analytical: analyticalStream,
      creative: creativeStream,
      practical: practicalStream,
    }
  };
}