import { Eye, EyeOff, Moon, Sun } from 'lucide-react';
import { useDisplay } from '../contexts/DisplayContext';
import { cn } from '../lib/utils';
import { Button } from './ui/button';

export default function DisplayControls({ className }) {
  const { hidden, theme, toggleAmounts, toggleTheme } = useDisplay();
  const isDark = theme === 'dark';
  const moneyLabel = hidden ? 'Vis beløp' : 'Skjul beløp';
  const themeLabel = isDark ? 'Bruk lyst tema' : 'Bruk mørkt tema';
  return (
    <div className={cn('flex items-center gap-0.5', className)}>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        aria-label={moneyLabel}
        title={moneyLabel}
        onClick={toggleAmounts}
        className={hidden ? 'text-primary' : ''}
      >
        {hidden ? <EyeOff /> : <Eye />}
      </Button>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        aria-label={themeLabel}
        title={themeLabel}
        onClick={toggleTheme}
      >
        {isDark ? <Sun /> : <Moon />}
      </Button>
    </div>
  );
}
