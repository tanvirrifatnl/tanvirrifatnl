export default function NavStyle() {
  return (
    <style>{`
      nav a[href^="/admin/collections/"]:not(:last-of-type)::after {
        content: '';
        display: block;
        height: 1px;
        background: var(--theme-elevation-200);
        margin: 4px 0;
      }
    `}</style>
  )
}
