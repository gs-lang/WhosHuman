import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, Users, MessageSquare, Trophy, ChevronRight, ChevronLeft } from "lucide-react";

interface OnboardingTutorialProps {
  onComplete?: () => void;
  externalOpen?: boolean;
  onExternalOpenChange?: (open: boolean) => void;
}

export default function OnboardingTutorial({ onComplete, externalOpen, onExternalOpenChange }: OnboardingTutorialProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  // Use external control if provided, otherwise use internal state
  const isOpen = externalOpen !== undefined ? externalOpen : internalOpen;
  const setIsOpen = onExternalOpenChange || setInternalOpen;

  useEffect(() => {
    // Only auto-show if not externally controlled
    if (externalOpen === undefined) {
      const hasSeenTutorial = localStorage.getItem("hasSeenTutorial");
      if (!hasSeenTutorial) {
        setInternalOpen(true);
      }
    }
  }, [externalOpen]);

  const handleComplete = () => {
    localStorage.setItem("hasSeenTutorial", "true");
    setIsOpen(false);
    onComplete?.();
  };

  const steps = [
    {
      icon: <Clock className="w-12 h-12 text-primary" />,
      title: "Welcome to COCKTAIL PARTY!",
      description: "A social deduction game where you identify AI players hidden among real humans. Can you spot who's real and who's not?",
      tips: [
        "Games are available daily from 7pm-8pm PST",
        "Click 'join party' to join a game",
        "Games auto-start when 4 players join (6 total with AI)",
        "Start your points balance at 300, games cost 100 to join",
        "Winners split the pot based on correct AI identification"
      ]
    },
    {
      icon: <MessageSquare className="w-12 h-12 text-chart-3" />,
      title: "How to Play",
      description: "Each game has three phases:",
      tips: [
        "Chat Phase: Talk about the topic with 6 players (20 messages total)",
        "Voting Phase: Select who you think is AI",
        "Results Phase: See who was AI and if you won!",
        "In Singles games, you can also select someone you're interested in"
      ]
    },
    {
      icon: <Users className="w-12 h-12 text-chart-2" />,
      title: "Choose Your Game Type",
      description: "Pick the experience that fits you:",
      tips: [
        "Cocktail Party for Singles: Share your profile (age, gender, city, email) and meet others with matching features",
        "Both game types have the same core gameplay",
        "Singles games add the element of connection",
        "At the end of the game, after voting for the AI, players select the other players they felt a connection with",
        "Players who match (both identified the other as a connection) are added into a new game",
        "At the end of the second game, if the connection remains, players are offered to be connected by email"
      ]
    },
    {
      icon: <Trophy className="w-12 h-12 text-chart-4" />,
      title: "Tips for Success",
      description: "Increase your chances of winning:",
      tips: [
        "Be natural and conversational in your messages",
        "React to what others say, not just the topic",
        "Use casual language, slang, or make typos",
        "Share personal thoughts and opinions",
        "Watch for subtle patterns in how players respond"
      ]
    }
  ];

  const currentStepData = steps[currentStep];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSkip = () => {
    handleComplete();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      if (!open) handleComplete();
    }}>
      <DialogContent className="max-w-2xl" data-testid="onboarding-tutorial">
        <DialogHeader>
          <div className="flex items-center justify-center mb-4">
            {currentStepData.icon}
          </div>
          <DialogTitle className="text-2xl text-center">{currentStepData.title}</DialogTitle>
          <DialogDescription className="text-center text-base">
            {currentStepData.description}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 my-4">
          {currentStepData.tips.map((tip, index) => (
            <div key={index} className="flex items-start gap-3 p-3 bg-accent/50 rounded-lg">
              <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-semibold text-primary">{index + 1}</span>
              </div>
              <p className="text-sm text-foreground flex-1">{tip}</p>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between pt-4 border-t">
          <div className="flex gap-1">
            {steps.map((_, index) => (
              <div
                key={index}
                className={`h-2 rounded-full transition-all ${
                  index === currentStep ? "w-8 bg-primary" : "w-2 bg-muted"
                }`}
              />
            ))}
          </div>

          <div className="flex gap-2">
            {currentStep > 0 && (
              <Button
                variant="outline"
                onClick={handlePrevious}
                data-testid="tutorial-previous"
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Previous
              </Button>
            )}
            {currentStep < steps.length - 1 ? (
              <>
                <Button
                  variant="ghost"
                  onClick={handleSkip}
                  data-testid="tutorial-skip"
                >
                  Skip
                </Button>
                <Button
                  onClick={handleNext}
                  data-testid="tutorial-next"
                >
                  Next
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </>
            ) : (
              <Button
                onClick={handleComplete}
                className="px-8"
                data-testid="tutorial-start"
              >
                Let's Play!
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
