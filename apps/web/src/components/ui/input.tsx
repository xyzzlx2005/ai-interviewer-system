import * as React from 'react'
import { Input as InputPrimitive } from '@base-ui/react/input'

import { cn } from '@/lib/utils'

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        'h-10 w-full min-w-0 rounded-lg border border-cyan-500/20 bg-[#0D1525] px-3 py-2 text-base text-foreground transition-all duration-200 outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-cyan-400 focus-visible:shadow-[0_0_0_2px_rgba(0,229,255,0.3),0_0_20px_rgba(0,229,255,0.2)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:shadow-[0_0_0_2px_rgba(255,82,82,0.3),0_0_20px_rgba(255,82,82,0.2)] md:text-sm',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
