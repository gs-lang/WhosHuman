import PotDisplay from '../PotDisplay';

export default function PotDisplayExample() {
  return (
    <div className="space-y-4 p-6">
      <PotDisplay amount={25.00} playerCount={6} />
      <PotDisplay amount={50.00} playerCount={10} />
    </div>
  );
}
