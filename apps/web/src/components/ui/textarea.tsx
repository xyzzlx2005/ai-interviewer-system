import * as React from 'react'

import { cn } from '@/lib/utils'

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'flex field-sizing-content min-h-24 w-full rounded-lg border border-cyan-500/20 bg-[#0D1525] px-3 py-2 text-base text-foreground transition-all duration-200 outline-none placeholder:text-muted-foreground focus-visible:border-cyan-400 focus-visible:shadow-[0_0_0_2px_rgba(0,229,255,0.3),0_0_20px_rgba(0,229,255,0.2)] disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:shadow-[0_0_0_2px_rgba(255,82,82,0.3),0_0_20px_rgba(255,82,82,0.2)] md:text-sm',
        className,
      )}
      {...props}
    />
  )
}

export { Textarea }
