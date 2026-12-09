const PATHS: Record<string, string> = {
  castle: 'M3 21V9l3-2v3h2V5l4-3 4 3v5h2V7l3 2v12zM10 21v-5a2 2 0 0 1 4 0v5',
  map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
  build: 'M14 4l6 6-3 3-6-6zM11 7l-8 8 3 3 8-8',
  people: 'M9 4.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zM2 20c0-4 3-6 7-6s7 2 7 6M17 6.5a2.5 2.5 0 1 1 0 5M17 14c3 0 5 2 5 5',
  dice: 'M12 2l9 5v10l-9 5-9-5V7zM12 2v20M3 7l9 5 9-5',
  scroll: 'M5 3h11l3 3v15H5zM9 9h6M9 13h6M9 17h4',
  clock: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7v5l3 2',
  shield: 'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5zM9 12l2 2 4-4',
  anvil: 'M3 15h13l2-3h3M6 15v3h9v-3M9 18v3h3v-3M14 3l-3 6M18 5l-4 4',
  book: 'M4 4h4v16H4zM8 6h4v14H8zM13 5l4-1 3 15-4 1z',
  leaf: 'M12 22V11M12 11c0-4 3-7 7-7 0 4-3 7-7 7zM12 14c0-3-2.5-5.5-6-5.5 0 3 2.5 5.5 6 5.5z',
  home: 'M4 21V10l8-6 8 6v11zM9 21v-6h6v6',
  cart: 'M7 7h13l-3 10H7zM7 7L5 3H2M9 20h.01M16 20h.01',
  spark: 'M12 2v6M12 16v6M2 12h6M16 12h6M5 5l4 4M15 15l4 4M5 19l4-4M15 9l4-4',
  bed: 'M3 18v-6h18v6M3 12V7h7v5M3 21v-3M21 21v-3',
  table: 'M3 10h18M5 10v9M19 10v9M10 6a2 2 0 1 1 4 0 2 2 0 0 1-4 0',
  chair: 'M7 3h10v9H7zM5 12h14v3H5zM7 15v6M17 15v6',
  fountain: 'M12 3v6M8 6c2 0 4 1 4 3 0-2 2-3 4-3M4 13h16a8 6 0 0 1-16 0zM9 20h6',
  pot: 'M5 11h14v3a7 7 0 0 1-14 0zM9 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4',
  crate: 'M4 8l8-4 8 4v10l-8 4-8-4zM4 8l8 4 8-4M12 12v10',
  star: 'M12 2l3 7 7 .5-5.5 4.5 2 7-6.5-4-6.5 4 2-7L2 9.5 9 9z',
  swords: 'M4 20l10-10M14 4h6v6M20 20L10 10M4 4v6h6',
  sun: 'M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2',
  hammer: 'M14 6l4 4-2 2-4-4zM12 8l-9 9 2 2 9-9M15 3l6 6',
  flower: 'M12 22v-8M12 8a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM12 8V4M9 11H5M15 11h4M12 14c-4 0-6 3-6 6',
  flask: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7 15h10',
  quill: 'M20 3c-8 1-13 7-14 15l-2 3M8 14h6M20 3l-4 9',
  horse: 'M6 21v-6l-3-3 4-6 3 1 2-3 2 3v4l5 4v6M14 21v-4',
  circle: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10z',
  mask: 'M4 5c3 2 13 2 16 0v6c0 5-4 9-8 9s-8-4-8-9zM8 10h2M14 10h2M9 15c2 1 4 1 6 0',
  trophy: 'M8 3h8v6a4 4 0 0 1-8 0zM8 5H4c0 3 2 5 4 5M16 5h4c0 3-2 5-4 5M12 13v4M8 21h8M10 17h4v4',
  lotus: 'M12 20c-5 0-9-3-9-7 3 0 6 2 9 7zM12 20c5 0 9-3 9-7-3 0-6 2-9 7zM12 20c-2-4-2-9 0-14 2 5 2 10 0 14z',
  paw: 'M12 13c3 0 5 3 5 5s-2 3-5 3-5-1-5-3 2-5 5-5zM6 9h.01M18 9h.01M9 5h.01M15 5h.01',
  moon: 'M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z',
  mug: 'M5 6h11v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM16 9h2a2 2 0 0 1 0 6h-2',
  gem: 'M6 3h12l4 6-10 12L2 9zM2 9h20M9 3l3 18 3-18',
  portal: 'M12 3c4 0 7 4 7 9s-3 9-7 9-7-4-7-9 3-9 7-9zM12 7c2 0 3 2 3 5s-1 5-3 5-3-2-3-5 1-5 3-5z',
  banner: 'M6 21V3M6 4h12l-3 4 3 4H6',
  plus: 'M12 5v14M5 12h14',
  back: 'M15 18l-6-6 6-6',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
  close: 'M6 6l12 12M18 6L6 18',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
};

export function Icon({ name, size = 24, className, strokeWidth = 1.7 }: { name: string; size?: number; className?: string; strokeWidth?: number }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name] ?? PATHS.castle} />
    </svg>
  );
}
