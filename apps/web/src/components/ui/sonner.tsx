import { useTheme } from 'next-themes'
import { Toaster as Sonner, type ToasterProps } from 'sonner'
import {
  CircleCheckIcon,
  InfoIcon,
  TriangleAlertIcon,
  OctagonXIcon,
  Loader2Icon,
} from 'lucide-react'

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = 'system' } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps['theme']}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          '--normal-bg': 'rgba(26, 34, 56, 0.85)',
          '--normal-text': '#e8ecf4',
          '--normal-border': 'rgba(0, 229, 255, 0.25)',
          '--border-radius': '8px',
          '--success-bg': 'rgba(26, 34, 56, 0.85)',
          '--success-text': '#00e676',
          '--success-border': 'rgba(0, 230, 118, 0.3)',
          '--error-bg': 'rgba(26, 34, 56, 0.85)',
          '--error-text': '#ff5252',
          '--error-border': 'rgba(255, 82, 82, 0.3)',
          '--warning-bg': 'rgba(26, 34, 56, 0.85)',
          '--warning-text': '#ffd740',
          '--warning-border': 'rgba(255, 215, 64, 0.3)',
          '--info-bg': 'rgba(26, 34, 56, 0.85)',
          '--info-text': '#00e5ff',
          '--info-border': 'rgba(0, 229, 255, 0.3)',
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast:
            'cn-toast backdrop-blur-md shadow-[0_0_0_1px_var(--normal-border),0_0_20px_rgba(0,229,255,0.1)] hover:shadow-[0_0_0_1px_var(--normal-border),0_0_30px_rgba(0,229,255,0.15)] transition-all duration-300',
          success:
            '!shadow-[0_0_0_1px_rgba(0,230,118,0.25),0_0_20px_rgba(0,230,118,0.1)] hover:!shadow-[0_0_0_1px_rgba(0,230,118,0.35),0_0_30px_rgba(0,230,118,0.15)]',
          error:
            '!shadow-[0_0_0_1px_rgba(255,82,82,0.25),0_0_20px_rgba(255,82,82,0.1)] hover:!shadow-[0_0_0_1px_rgba(255,82,82,0.35),0_0_30px_rgba(255,82,82,0.15)]',
          warning:
            '!shadow-[0_0_0_1px_rgba(255,215,64,0.25),0_0_20px_rgba(255,215,64,0.1)] hover:!shadow-[0_0_0_1px_rgba(255,215,64,0.35),0_0_30px_rgba(255,215,64,0.15)]',
          info: '!shadow-[0_0_0_1px_rgba(0,229,255,0.25),0_0_20px_rgba(0,229,255,0.1)] hover:!shadow-[0_0_0_1px_rgba(0,229,255,0.35),0_0_30px_rgba(0,229,255,0.15)]',
          title: 'font-semibold',
          description: 'text-sm opacity-80',
          closeButton: 'hover:bg-white/10 hover:text-foreground transition-colors',
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
