import type { SVGProps } from 'react';

export function Logo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M15.5 4H8.5L3 9l5.5 5.5v5.5h7V14.5L21 9l-5.5-5Z" />
      <path d="M8.5 4v5.5L3 14.5" />
      <path d="M15.5 4v5.5L21 14.5" />
      <path d="M12 2v2.5" />
      <path d="m8.5 20 3.5-3.5 3.5 3.5" />
    </svg>
  );
}
