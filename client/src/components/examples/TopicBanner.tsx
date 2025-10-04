import TopicBanner from '../TopicBanner';

export default function TopicBannerExample() {
  return (
    <div className="space-y-4 p-6 max-w-2xl">
      <TopicBanner topic="Immigration and Identity" roundNumber={1} />
      <TopicBanner topic="Technology and Privacy" roundNumber={2} />
    </div>
  );
}
