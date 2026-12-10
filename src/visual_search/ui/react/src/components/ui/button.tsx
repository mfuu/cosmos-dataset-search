import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 rounded-md font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60',
  {
    variants: {
      variant: {
        primary:
          'bg-brand text-on-brand hover:bg-brand-hover disabled:bg-surface-hover disabled:text-disabled',
        ghost: 'bg-transparent text-ink hover:bg-ink/5 disabled:text-muted',
        outline:
          'border border-line bg-surface-outline text-ink hover:bg-surface-hover disabled:opacity-50',
        light: 'bg-ink text-on-light hover:bg-ink-light',
      },
      size: {
        default: 'px-4 py-2 text-sm',
        xs: 'px-2 py-1.5 text-xs',
        sm: 'px-3 py-2 text-xs',
        lg: 'px-7 py-3 text-sm',
        icon: 'p-0',
      },
    },
    defaultVariants: { variant: 'primary', size: 'default' },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
    );
  },
);
Button.displayName = 'Button';
