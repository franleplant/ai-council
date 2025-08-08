import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { Scale } from "lucide-react";
import { cn } from "@/lib/utils";

interface MediatorCardProps {
  response?: {
    content: string;
    timestamp: Date | string;
    isLoading?: boolean;
    error?: string;
  };
  className?: string;
}

export function MediatorCard({ response, className }: MediatorCardProps) {
  return (
    <Card className={cn("h-full", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <Avatar className="bg-amber-500">
            <AvatarFallback className="text-white font-semibold">
              M
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <CardTitle className="text-lg flex items-center gap-2">
              <Scale className="h-5 w-5" />
              Mediator
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Synthesizes perspectives into balanced recommendations
            </p>
          </div>
          <Badge variant="secondary" className="bg-amber-100 text-amber-800">
            mediator
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        {response?.isLoading ? (
          <div className="flex items-center justify-center py-8">
            <LoadingSpinner size="md" />
            <span className="ml-2 text-sm text-muted-foreground">
              Mediating council responses...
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
              Mediated at {new Date(response.timestamp).toLocaleTimeString()}
            </div>
          </div>
        ) : (
          <div className="text-muted-foreground text-sm py-8 text-center">
            Waiting for council responses...
          </div>
        )}
      </CardContent>
    </Card>
  );
}