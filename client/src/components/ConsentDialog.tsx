import { useWebSocketContext } from "@/contexts/WebSocketContext";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Heart } from "lucide-react";

export default function ConsentDialog() {
  const { consentRequest, sendConsentResponse } = useWebSocketContext();

  if (!consentRequest) return null;

  const handleConsent = (consent: 'yes' | 'no') => {
    sendConsentResponse(consentRequest.matchId, consent);
  };

  return (
    <AlertDialog open={!!consentRequest}>
      <AlertDialogContent data-testid="consent-dialog">
        <AlertDialogHeader>
          <div className="flex items-center gap-2 mb-2">
            <Heart className="h-6 w-6 text-chart-4" />
            <AlertDialogTitle>You Matched!</AlertDialogTitle>
          </div>
          <AlertDialogDescription>
            You and <span className="font-semibold text-foreground">{consentRequest.otherPlayerName}</span> both liked each other in two games! 
            Would you like to share your contact information with them?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel 
            onClick={() => handleConsent('no')}
            data-testid="button-consent-no"
          >
            No thanks
          </AlertDialogCancel>
          <AlertDialogAction 
            onClick={() => handleConsent('yes')}
            data-testid="button-consent-yes"
          >
            Yes, connect us!
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
