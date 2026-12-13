import { Toaster as Sonner, toast } from 'sonner';
import { useDisplay } from '../../contexts/DisplayContext';

const Toaster = ({ ...props }) => {
  const { theme } = useDisplay();
  return (
    <Sonner
      theme={theme}
      className="toaster group"
      style={{ zIndex: 10000 }}
      toastOptions={{
        classNames: {
          toast:
            'group toast group-[.toaster]:bg-popover group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-popover group-[.toaster]:rounded-lg',
          description: 'group-[.toast]:text-muted-foreground',
          actionButton: 'group-[.toast]:bg-primary group-[.toast]:text-primary-foreground',
          cancelButton: 'group-[.toast]:bg-muted group-[.toast]:text-muted-foreground',
        },
      }}
      {...props}
    />
  );
};

export { toast, Toaster };
