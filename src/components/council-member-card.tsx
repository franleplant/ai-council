import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { Brain, Lightbulb, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CouncilMember } from "@/lib/config";
import type { CouncilResponse } from "@/types";

interface CouncilMemberCardProps {
  member: CouncilMember;
  response?: CouncilResponse;
  className?: string;
}

const memberConfig = {
  left: {
    title: "Cassius – The Strategist",
    description: "Sharp-minded strategist embodying cunning and tactical foresight",
    icon: Brain,
    color: "bg-blue-100 text-blue-800",
    avatarColor: "bg-blue-500",
    fallback: "C",
  },
  middle: {
    title: "Octavia – The Diplomat", 
    description: "Skilled negotiator symbolizing loyalty and political wisdom",
    icon: Lightbulb,
    color: "bg-purple-100 text-purple-800",
    avatarColor: "bg-purple-500",
    fallback: "O",
  },
  right: {
    title: "Severus – The Enforcer",
    description: "Disciplined leader standing for decisive action and resilience",
    icon: Wrench,
    color: "bg-green-100 text-green-800", 
    avatarColor: "bg-green-500",
    fallback: "S",
  },
} as const;

export function CouncilMemberCard({ member, response, className }: CouncilMemberCardProps) {
  const config = memberConfig[member];
  const Icon = config.icon;

  return (
    <Card className={cn("h-full", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <Avatar className={config.avatarColor}>
            <AvatarFallback className="text-white font-semibold">
              {config.fallback}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <CardTitle className="text-lg flex items-center gap-2">
              <Icon className="h-5 w-5" />
              {config.title}
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {config.description}
            </p>
          </div>
          <Badge variant="secondary" className={config.color}>
            {member}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        {response?.isLoading ? (
          <div className="flex items-center justify-center py-8">
            <LoadingSpinner size="md" />
            <span className="ml-2 text-sm text-muted-foreground">
              Thinking...
            </span>
          </div>
        ) : response?.error ? (
          <div className="text-red-600 text-sm p-4 bg-red-50 rounded-md">
            <strong>Error:</strong> {response.error}
          </div>
        ) : response?.content ? (
          <div className="prose prose-sm max-w-none">
            <div className="whitespace-pre-wrap text-sm leading-relaxed">
              {response.content}
            </div>
            <div className="text-xs text-muted-foreground mt-3 pt-3 border-t">
              Responded at {new Date(response.timestamp).toLocaleTimeString()}
            </div>
          </div>
        ) : (
          <div className="text-muted-foreground text-sm py-8 text-center">
            Waiting for question...
          </div>
        )}
      </CardContent>
    </Card>
  );
}