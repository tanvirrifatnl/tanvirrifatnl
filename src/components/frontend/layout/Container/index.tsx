import React from 'react'

function Container({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div id="container" className={className}>{children}</div>
}

export default Container
