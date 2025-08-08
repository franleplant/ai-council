"use client";

import { useCouncilMemberStream } from "./use-council";

export interface Props {
  question: string;
}

export default function useCouncilStreaming({ question }: Props) {
  const enabled = !!question;

  const leftStream = useCouncilMemberStream({ member: 'left', question, enabled });
  const middleStream = useCouncilMemberStream({ member: 'middle', question, enabled });
  const rightStream = useCouncilMemberStream({ member: 'right', question, enabled });

  const areAllComplete = leftStream.isSuccess && middleStream.isSuccess && rightStream.isSuccess;
  
  return {
    areAllComplete,
    queries: {
      left: leftStream,
      middle: middleStream,
      right: rightStream,
    }
  };
}