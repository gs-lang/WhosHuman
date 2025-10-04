interface TopicBannerProps {
  topic: string;
  roundNumber?: number;
}

export default function TopicBanner({ topic, roundNumber = 1 }: TopicBannerProps) {
  return (
    <div className="w-full bg-gradient-to-r from-primary to-chart-5 p-6 rounded-lg" data-testid="banner-topic">
      <div className="text-center">
        {roundNumber && (
          <p className="text-primary-foreground/80 text-sm font-medium mb-1">Round {roundNumber}</p>
        )}
        <h2 className="text-2xl md:text-3xl font-display font-bold text-primary-foreground">
          {topic}
        </h2>
      </div>
    </div>
  );
}
