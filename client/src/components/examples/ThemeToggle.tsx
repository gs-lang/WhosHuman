import ThemeToggle from '../ThemeToggle';

export default function ThemeToggleExample() {
  return (
    <div className="flex items-center gap-4 p-6">
      <ThemeToggle />
      <span className="text-sm text-muted-foreground">Toggle theme</span>
    </div>
  );
}
