import React from 'react'
import { render, type RenderOptions, type RenderResult } from '@testing-library/react'
import { MemoryRouter, type MemoryRouterProps } from 'react-router-dom'

interface RenderWithRouterOptions extends Omit<RenderOptions, 'wrapper'> {
  route?: string
  routerProps?: Omit<MemoryRouterProps, 'children' | 'initialEntries'>
}

function renderWithRouter(
  ui: React.ReactElement,
  options: RenderWithRouterOptions = {},
): RenderResult {
  const { route = '/', routerProps, ...renderOptions } = options

  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <MemoryRouter initialEntries={[route]} {...routerProps}>
      {children}
    </MemoryRouter>
  )

  return render(ui, { wrapper: Wrapper, ...renderOptions })
}

export { renderWithRouter }
