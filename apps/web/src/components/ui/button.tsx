import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

const buttonVariants = cva(
  "group/button relative inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all duration-200 outline-none select-none focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        primary:
          'bg-gradient-to-r from-cyan-400 to-purple-500 text-background font-semibold shadow-[0_0_0_1px_rgba(0,229,255,0.3),0_0_20px_rgba(0,229,255,0.3)] hover:brightness-110 hover:shadow-[0_0_0_1px_rgba(0,229,255,0.5),0_0_30px_rgba(0,229,255,0.5)] focus-visible:shadow-[0_0_0_2px_rgba(0,229,255,0.6),0_0_40px_rgba(0,229,255,0.4)] active:brightness-95',
        secondary:
          'bg-card/80 backdrop-blur-sm text-foreground border border-cyan-500/30 shadow-[0_0_0_1px_rgba(0,229,255,0.1),0_0_15px_rgba(0,229,255,0.1)] hover:bg-card/90 hover:border-cyan-400/50 hover:shadow-[0_0_0_1px_rgba(0,229,255,0.2),0_0_25px_rgba(0,229,255,0.2)] focus-visible:shadow-[0_0_0_2px_rgba(0,229,255,0.4),0_0_30px_rgba(0,229,255,0.25)]',
        outline:
          'bg-transparent text-cyan-400 border border-cyan-400/60 shadow-[0_0_10px_rgba(0,229,255,0.15)] hover:bg-cyan-400/10 hover:border-cyan-300 hover:shadow-[0_0_0_1px_rgba(0,229,255,0.4),0_0_20px_rgba(0,229,255,0.3)] focus-visible:shadow-[0_0_0_2px_rgba(0,229,255,0.6),0_0_30px_rgba(0,229,255,0.4)]',
        ghost:
          'bg-transparent text-foreground hover:bg-muted/50 hover:text-cyan-300 focus-visible:bg-muted/60 focus-visible:text-cyan-300',
        destructive:
          'bg-destructive/15 text-destructive border border-destructive/40 shadow-[0_0_10px_rgba(255,82,82,0.15)] hover:bg-destructive/25 hover:border-destructive/60 hover:shadow-[0_0_0_1px_rgba(255,82,82,0.3),0_0_20px_rgba(255,82,82,0.25)] focus-visible:shadow-[0_0_0_2px_rgba(255,82,82,0.5),0_0_30px_rgba(255,82,82,0.35)]',
      },
      size: {
        sm: 'h-8 gap-1.5 px-3 text-xs has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        md: 'h-10 gap-2 px-4 text-sm has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3',
        lg: 'h-12 gap-2.5 px-6 text-base has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4',
        icon: 'size-10',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
)

function Button({
  className,
  variant = 'primary',
  size = 'md',
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
