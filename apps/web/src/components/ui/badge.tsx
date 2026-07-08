import { mergeProps } from '@base-ui/react/merge-props'
import { useRender } from '@base-ui/react/use-render'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'group/badge inline-flex h-6 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-md border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap transition-all duration-200 focus-visible:outline-none [&>svg]:pointer-events-none [&>svg]:size-3!',
  {
    variants: {
      variant: {
        default:
          'bg-cyan-500/15 text-cyan-300 border-cyan-500/30 [a]:hover:bg-cyan-500/25 [a]:hover:border-cyan-400/50',
        secondary:
          'bg-secondary/15 text-secondary border-secondary/30 [a]:hover:bg-secondary/25 [a]:hover:border-secondary/50',
        success:
          'bg-success/15 text-success border-success/30 [a]:hover:bg-success/25 [a]:hover:border-success/50',
        warning:
          'bg-warning/15 text-warning border-warning/30 [a]:hover:bg-warning/25 [a]:hover:border-warning/50',
        error:
          'bg-destructive/15 text-destructive border-destructive/30 [a]:hover:bg-destructive/25 [a]:hover:border-destructive/50',
        destructive:
          'bg-destructive/15 text-destructive border-destructive/30 [a]:hover:bg-destructive/25 [a]:hover:border-destructive/50',
        outline:
          'bg-transparent text-foreground border-border [a]:hover:bg-muted/50 [a]:hover:border-cyan-500/40 [a]:hover:text-cyan-300',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

function Badge({
  className,
  variant = 'default',
  render,
  ...props
}: useRender.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: 'span',
    props: mergeProps<'span'>(
      {
        className: cn(badgeVariants({ variant }), className),
      },
      props,
    ),
    render,
    state: {
      slot: 'badge',
      variant,
    },
  })
}

export { Badge, badgeVariants }
