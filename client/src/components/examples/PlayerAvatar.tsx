import PlayerAvatar from '../PlayerAvatar';

export default function PlayerAvatarExample() {
  return (
    <div className="flex items-center gap-4 p-6">
      <PlayerAvatar name="Diego Martinez" color="#8b5cf6" size="sm" />
      <PlayerAvatar name="Priya Patel" color="#06b6d4" size="md" />
      <PlayerAvatar name="Sam Wilson" color="#f59e0b" size="lg" />
      <PlayerAvatar name="Alex Chen" color="#ef4444" size="md" isEliminated />
    </div>
  );
}
