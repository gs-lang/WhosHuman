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
import { Bot, MessageSquare, Vote, Trophy, ChevronRight, ChevronLeft } from "lucide-react";

interface OnboardingTutorialProps {
  onComplete?: () => void;
}

export default function OnboardingTutorial({ onComplete }: OnboardingTutorialProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    const hasSeenTutorial = localStorage.getItem("hasSeenTutorial");
    if (!hasSeenTutorial) {
      setIsOpen(true);
    }
  }, []);

  const handleComplete = () => {
    localStorage.setItem("hasSeenTutorial", "true");
    setIsOpen(false);
    onComplete?.();
  };

  const steps = [
    {
      icon: <MessageSquare className="w-12 h-12 text-primary" />,
      title: "Welcome to COCKTAIL PARTY!",
      description: "A social deduction game where you identify AI players hidden among real humans. Can you spot who's real and who's not?",
      tips: [
        "Chat with other players about the game topic",
        "Pay attention to how people write and respond",
        "AI players try to blend in, but they're not perfect"
      ]
    },
    {
      icon: <Bot className="w-12 h-12 text-destructive" />,
      title: "Spotting AI Players",
      description: "Look for these clues to identify AI players:",
      tips: [
        "Perfect grammar and punctuation (humans make typos!)",
        "Overly formal or robotic language",
        "Generic responses that could fit any topic",
        "Lack of personal opinions or emotions",
        "Too consistent writing style"
      ]
    },
    {
      icon: <Vote className="w-12 h-12 text-chart-2" />,
      title: "How to Play",
      description: "Each game has three phases:",
      tips: [
        "Chat Phase: Talk about the topic (20 messages total)",
        "Voting Phase: Select who you think is AI",
        "Results Phase: See who was AI and if you won!",
        "Winners split the pot based on correct votes"
      ]
    },
    {
      icon: <Trophy className="w-12 h-12 text-chart-3" />,
      title: "Tips for Success",
      description: "Increase your chances of winning:",
      tips: [
        "Be natural and conversational in your messages",
        "React to what others say, not just the topic",
        "Use casual language, slang, or make typos",
        "Share personal thoughts and opinions",
        "Watch the message counter to pace yourself"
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
