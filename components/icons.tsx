import { ReactNode } from "react";

type P = { className?: string };
const mk = (children: ReactNode) =>
  function Icon({ className = "h-6 w-6" }: P) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {children}
      </svg>
    );
  };

export const MenuIcon = mk(<path d="M3 6h18M3 12h18M3 18h18" />);
export const SearchIcon = mk(<><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>);
export const CloseIcon = mk(<path d="M6 6l12 12M18 6 6 18" />);
export const MicIcon = mk(<><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></>);
export const PlusIcon = mk(<path d="M12 4v16M4 12h16" />);
export const BellIcon = mk(<><path d="M6 17v-6a6 6 0 0 1 12 0v6l1.5 2h-15z" /><path d="M10 21.5h4" /></>);
export const HomeIcon = mk(<path d="M4 10.5 12 4l8 6.5V20h-5.5v-6h-5v6H4z" />);
export const SubsIcon = mk(<><rect x="4" y="8.5" width="16" height="11" rx="2" /><path d="M7 5.5h10M10.5 12.3l3.5 2-3.5 2z" /></>);
export const ThumbUpIcon = mk(<path d="M7 10v10H4V10zM7 10l4-7c1.5 0 2.5 1 2.2 2.5L12.7 9H19a1.8 1.8 0 0 1 1.7 2.3l-1.8 7A2 2 0 0 1 17 20H7" />);
export const ThumbDownIcon = mk(<g transform="rotate(180 12 12)"><path d="M7 10v10H4V10zM7 10l4-7c1.5 0 2.5 1 2.2 2.5L12.7 9H19a1.8 1.8 0 0 1 1.7 2.3l-1.8 7A2 2 0 0 1 17 20H7" /></g>);
export const ShareIcon = mk(<path d="M14 5l7 6.5L14 18v-4c-5 0-8 1.5-10.5 5 .5-6 4-10.5 10.5-11z" />);
export const DownloadIcon = mk(<path d="M12 4v11M7.5 11 12 15.5 16.5 11M5 20h14" />);
export const ImportIcon = mk(<path d="M12 16V4M7.5 8.5 12 4l4.5 4.5M5 20h14" />);
export const VideoPlusIcon = mk(<path d="M16 10l5-3v10l-5-3M5 6h9a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM9.5 9.5v5M7 12h5" />);
export const ExternalIcon = mk(<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />);
export const TrashIcon = mk(<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />);
export const ChevronDownIcon = mk(<path d="m6 9 6 6 6-6" />);
export const ChevronUpIcon = mk(<path d="m6 15 6-6 6 6" />);
export const ChevronRightIcon = mk(<path d="m9 6 6 6-6 6" />);
export const MoreIcon = (({ className = "h-6 w-6" }: P) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" />
  </svg>
));
