import { ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface PageCardProps {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  children: ReactNode;
  onPrev?: () => void;
  onNext?: () => void;
  nextLabel?: string;
  prevLabel?: string;
  nextDisabled?: boolean;
  className?: string;
}

export const PageCard = ({ 
  title, 
  subtitle, 
  icon, 
  children, 
  onPrev, 
  onNext,
  nextLabel = "Next",
  prevLabel = "Back",
  nextDisabled = false,
  className 
}: PageCardProps) => {
  return (
    <div 
      className={cn(
        "max-w-3xl bg-card rounded-2xl p-6 sm:p-8 shadow-soft border border-border",
        "animate-fade-in transition-all duration-300",
        className
      )}
      style={{ background: 'var(--gradient-card)' }}
    >
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        {icon && (
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary transition-transform hover:scale-110">
            {icon}
          </div>
        )}
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-foreground">{title}</h2>
          {subtitle && (
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="space-y-6">
        {children}
      </div>

      {/* Navigation */}
      {(onPrev || onNext) && (
        <div className="flex justify-between items-center mt-8 pt-6 border-t border-border">
          {onPrev ? (
            <Button 
              variant="outline" 
              onClick={onPrev} 
              className="gap-2 hover:scale-105 active:scale-95 transition-transform"
            >
              <ChevronLeft className="w-4 h-4" />
              {prevLabel}
            </Button>
          ) : <div />}
          {onNext && (
            <Button 
              onClick={onNext} 
              disabled={nextDisabled}
              className="gap-2 hover:scale-105 active:scale-95 transition-transform"
            >
              {nextLabel}
              <ChevronRight className="w-4 h-4" />
            </Button>
          )}
        </div>
      )}
    </div>
  );
};
