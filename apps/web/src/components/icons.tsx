type P = { className?: string };
const I = ({ className = "size-5", children, fill = false }: P & { children: React.ReactNode; fill?: boolean }) => (
  <svg viewBox="0 0 24 24" className={className} fill={fill ? "currentColor" : "none"} stroke={fill ? "none" : "currentColor"} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export const SearchIcon = (p: P) => (<I {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></I>);
export const CartIcon = (p: P) => (<I {...p}><path d="M3 4h2.2l2.3 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.1" /><circle cx="10" cy="20.5" r="1.3" /><circle cx="17.5" cy="20.5" r="1.3" /></I>);
export const UserIcon = (p: P) => (<I {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></I>);
export const StoreIcon = (p: P) => (<I {...p}><path d="M4 9.5 5.5 4h13L20 9.5a3 3 0 0 1-5.3 1.9 3 3 0 0 1-5.4 0A3 3 0 0 1 4 9.5z" /><path d="M5 12v8h14v-8M10 20v-5h4v5" /></I>);
export const StarIcon = (p: P) => (<I {...p} fill><path d="m12 2.8 2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z" /></I>);
export const TruckIcon = (p: P) => (<I {...p}><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="18" r="1.8" /><circle cx="17.5" cy="18" r="1.8" /></I>);
export const CheckIcon = (p: P) => (<I {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></I>);
export const XIcon = (p: P) => (<I {...p}><path d="M6 6l12 12M18 6 6 18" /></I>);
export const PlusIcon = (p: P) => (<I {...p}><path d="M12 5v14M5 12h14" /></I>);
export const MinusIcon = (p: P) => (<I {...p}><path d="M5 12h14" /></I>);
export const TrashIcon = (p: P) => (<I {...p}><path d="M4.5 6.5h15M9.5 6.5V4h5v2.5M6.5 6.5l1 13.5h9l1-13.5" /></I>);
export const ChevronRight = (p: P) => (<I {...p}><path d="m9.5 6 6 6-6 6" /></I>);
export const ChevronLeft = (p: P) => (<I {...p}><path d="m14.5 6-6 6 6 6" /></I>);
export const BoltIcon = (p: P) => (<I {...p} fill><path d="M13.5 2 4 13.5h6.5L9.5 22 20 10h-6.5z" /></I>);
export const PinIcon = (p: P) => (<I {...p}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></I>);
export const PackageIcon = (p: P) => (<I {...p}><path d="M12 3 20 7.5v9L12 21l-8-4.5v-9z" /><path d="M4 7.5 12 12l8-4.5M12 12v9M8 5.2l8 4.6" /></I>);
export const ReceiptIcon = (p: P) => (<I {...p}><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6M9 16h3" /></I>);
export const TicketIcon = (p: P) => (<I {...p}><path d="M3 8a2 2 0 0 0 0 4v4h18v-4a2 2 0 0 1 0-4V4H3z" transform="translate(0 2)" /><path d="M14 6v12" strokeDasharray="2 2" /></I>);
export const LogoutIcon = (p: P) => (<I {...p}><path d="M14.5 4H18a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3.5M10 16.5 5.5 12 10 7.5M5.5 12H15" /></I>);
export const GridIcon = (p: P) => (<I {...p}><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></I>);
export const ChartIcon = (p: P) => (<I {...p}><path d="M4 20V4M4 20h16" /><path d="m7.5 15 4-4.5 3 3L19 8" /></I>);
export const ChatIcon = (p: P) => (<I {...p}><path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z" /></I>);
export const ShieldIcon = (p: P) => (<I {...p}><path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6z" /><path d="m9 12 2 2 4-4" /></I>);
export const ImageIcon = (p: P) => (<I {...p}><rect x="3.5" y="4.5" width="17" height="15" rx="2" /><circle cx="9" cy="10" r="1.8" /><path d="m4 18 5-5 4 4 2.5-2.5L20 19" /></I>);
export const ClockIcon = (p: P) => (<I {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></I>);
export const CopyIcon = (p: P) => (<I {...p}><rect x="8.5" y="8.5" width="12" height="12" rx="2.5" /><path d="M15.5 8.5V6A2.5 2.5 0 0 0 13 3.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5" /></I>);
