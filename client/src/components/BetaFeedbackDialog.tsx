import { useState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Lightbulb, Loader2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface BetaFeedbackDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultEmail?: string;
  defaultName?: string;
}

export default function BetaFeedbackDialog({
  open,
  onOpenChange,
  defaultEmail = "",
  defaultName = "",
}: BetaFeedbackDialogProps) {
  const [feedback, setFeedback] = useState("");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const { toast } = useToast();
  const prevDefaultEmail = useRef<string>(defaultEmail);
  const prevDefaultName = useRef<string>(defaultName);
  const isInitialized = useRef(false);

  // Initialize from localStorage on first mount
  useEffect(() => {
    if (!isInitialized.current) {
      isInitialized.current = true;
      try {
        const savedEmail = localStorage.getItem('feedbackEmail') || "";
        const savedName = localStorage.getItem('feedbackName') || "";
        // Use props if provided, otherwise use localStorage
        setEmail(defaultEmail || savedEmail);
        setName(defaultName || savedName);
      } catch (error) {
        setEmail(defaultEmail);
        setName(defaultName);
      }
    }
  }, []);

  // Sync with props only when they actually change from previous value
  useEffect(() => {
    if (isInitialized.current && defaultEmail !== prevDefaultEmail.current) {
      prevDefaultEmail.current = defaultEmail;
      setEmail(defaultEmail);
    }
  }, [defaultEmail]);

  useEffect(() => {
    if (isInitialized.current && defaultName !== prevDefaultName.current) {
      prevDefaultName.current = defaultName;
      setName(defaultName);
    }
  }, [defaultName]);

  const feedbackMutation = useMutation({
    mutationFn: async (data: { feedback: string; email?: string; name?: string }) => {
      const res = await apiRequest("POST", "/api/beta-feedback", data);
      return await res.json();
    },
    onSuccess: () => {
      // Save email and name to localStorage for future use
      try {
        if (email.trim()) {
          localStorage.setItem('feedbackEmail', email.trim());
        }
        if (name.trim()) {
          localStorage.setItem('feedbackName', name.trim());
        }
      } catch (error) {
        // Silently fail if localStorage unavailable
        console.warn('Could not save feedback info to localStorage:', error);
      }
      
      toast({
        title: "Feedback sent!",
        description: "Thank you for helping us improve COCKTAIL PARTY!",
      });
      setFeedback("");
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Failed to send feedback",
        description: error.message || "Please try again later",
      });
    },
  });

  const handleSubmit = () => {
    if (!feedback.trim()) {
      toast({
        variant: "destructive",
        title: "Feedback required",
        description: "Please enter your feedback before submitting",
      });
      return;
    }

    if (feedback.length > 5000) {
      toast({
        variant: "destructive",
        title: "Feedback too long",
        description: "Please limit your feedback to 5000 characters",
      });
      return;
    }

    feedbackMutation.mutate({
      feedback: feedback.trim(),
      email: email.trim() || undefined,
      name: name.trim() || undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl" data-testid="beta-feedback-dialog">
        <DialogHeader>
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
              <Lightbulb className="w-6 h-6 text-primary" />
            </div>
            <DialogTitle className="text-2xl">Share Your Feedback</DialogTitle>
          </div>
          <DialogDescription className="text-center text-base">
            This is the BETA version of this game. Your suggestions and critiques will make the game better!! Please send any and all ideas.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          <div>
            <label className="text-sm font-medium mb-2 block">
              Your Feedback <span className="text-destructive">*</span>
            </label>
            <Textarea
              placeholder="Share your thoughts, suggestions, bugs, or any ideas you have..."
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              className="min-h-[150px] resize-none"
              maxLength={5000}
              data-testid="input-feedback"
            />
            <p className="text-xs text-muted-foreground mt-1">
              {feedback.length}/5000 characters
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">
                Email (optional)
              </label>
              <Input
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                data-testid="input-feedback-email"
              />
              <p className="text-xs text-muted-foreground mt-1">
                In case we need to follow up
              </p>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">
                Name (optional)
              </label>
              <Input
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                data-testid="input-feedback-name"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={feedbackMutation.isPending}
            data-testid="button-cancel-feedback"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!feedback.trim() || feedbackMutation.isPending}
            data-testid="button-submit-feedback"
          >
            {feedbackMutation.isPending && (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            )}
            Send Feedback
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
