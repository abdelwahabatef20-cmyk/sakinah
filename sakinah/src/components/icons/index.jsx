function Svg({ size = 20, children, ...rest }) {
    return (<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...rest}>
      {children}
    </svg>);
}
export const SunIcon = (p) => (<Svg {...p}>
    <circle cx="12" cy="12" r="4"/>
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>
  </Svg>);
export const BellIcon = (p) => (<Svg {...p}>
  <path d="M12 3.5a5.5 5.5 0 0 0-5.5 5.5v3c0 .7-.2 1.3-.6 1.9L4.5 16h15l-1.4-2.1a3.4 3.4 0 0 1-.6-1.9V9A5.5 5.5 0 0 0 12 3.5Z"/>
  <path d="M9.7 18.5a2.4 2.4 0 0 0 4.6 0"/>
</Svg>);

export const MoonIcon = (p) => (<Svg {...p}>
    <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>
  </Svg>);
export const MenuIcon = (p) => (<Svg {...p}>
    <path d="M4 7h16M4 12h16M4 17h16"/>
  </Svg>);
export const CloseIcon = (p) => (<Svg {...p}>
    <path d="M6 6l12 12M18 6L6 18"/>
  </Svg>);
export const PlayIcon = (p) => (<Svg {...p}>
    <path d="M8 5.5v13l10-6.5-10-6.5Z" fill="currentColor" stroke="none"/>
  </Svg>);
export const PauseIcon = (p) => (<Svg {...p}>
    <rect x="7" y="5" width="3.6" height="14" rx="1" fill="currentColor" stroke="none"/>
    <rect x="13.4" y="5" width="3.6" height="14" rx="1" fill="currentColor" stroke="none"/>
  </Svg>);
export const SkipBackIcon = (p) => (<Svg {...p}>
    <path d="M18 6v12L9 12l9-6Z" fill="currentColor" stroke="none"/>
    <path d="M6 5v14"/>
  </Svg>);
export const SkipForwardIcon = (p) => (<Svg {...p}>
    <path d="M6 6v12l9-6-9-6Z" fill="currentColor" stroke="none"/>
    <path d="M18 5v14"/>
  </Svg>);
export const VolumeIcon = (p) => (<Svg {...p}>
    <path d="M4 9.5h3l4-3.5v12l-4-3.5H4v-5Z"/>
    <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>
  </Svg>);
export const VolumeMuteIcon = (p) => (<Svg {...p}>
    <path d="M4 9.5h3l4-3.5v12l-4-3.5H4v-5Z"/>
    <path d="M16 10l4 4M20 10l-4 4"/>
  </Svg>);
export const BookmarkIcon = (p) => (<Svg {...p}>
    <path d="M6.5 4h11a1 1 0 0 1 1 1v15l-6.5-4L5.5 20V5a1 1 0 0 1 1-1Z"/>
  </Svg>);
export const BookmarkFilledIcon = (p) => (<Svg {...p}>
    <path d="M6.5 4h11a1 1 0 0 1 1 1v15l-6.5-4L5.5 20V5a1 1 0 0 1 1-1Z" fill="currentColor"/>
  </Svg>);
export const LinkIcon = (p) => (<Svg {...p}>
    <path d="M10 13.5a4 4 0 0 0 5.7 0l2.6-2.6a4 4 0 0 0-5.7-5.7L11.4 6.4"/>
    <path d="M14 10.5a4 4 0 0 0-5.7 0L5.7 13a4 4 0 0 0 5.7 5.7l1.2-1.2"/>
  </Svg>);
export const SearchIcon = (p) => (<Svg {...p}>
    <circle cx="11" cy="11" r="6.5"/>
    <path d="m16 16 4 4"/>
  </Svg>);
export const ChevronIcon = (p) => (<Svg {...p}>
    <path d="m9 5 7 7-7 7"/>
  </Svg>);
export const BookIcon = (p) => (<Svg {...p}>
    <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5V5.5Z"/>
    <path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H19"/>
    <path d="M9 7.5h6"/>
  </Svg>);
export const HeadphonesIcon = (p) => (<Svg {...p}>
    <path d="M4 15v-3a8 8 0 0 1 16 0v3"/>
    <path d="M4 15h3v5H5.5A1.5 1.5 0 0 1 4 18.5V15ZM20 15h-3v5h1.5a1.5 1.5 0 0 0 1.5-1.5V15Z"/>
  </Svg>);
export const ScrollIcon = (p) => (<Svg {...p}>
    <path d="M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 0 2 2H8a2 2 0 0 1-2-2V4Z"/>
    <path d="M6 4a2 2 0 0 0-2 2v1h2M10 8.5h6M10 12h6M10 15.5h4"/>
  </Svg>);
export const ImageIcon = (p) => (<Svg {...p}>
    <rect x="3.5" y="5" width="17" height="14" rx="2"/>
    <circle cx="9" cy="10" r="1.6"/>
    <path d="m4.5 17 4.8-4.6a1.6 1.6 0 0 1 2.2 0l2.3 2.2 1.8-1.7a1.6 1.6 0 0 1 2.2 0l2.7 2.6"/>
  </Svg>);
export const TrophyIcon = (p) => (<Svg {...p}>
    <path d="M8 4h8v4a4 4 0 0 1-8 0V4Z"/>
    <path d="M8 5H5v2a3 3 0 0 0 3 3M16 5h3v2a3 3 0 0 1-3 3"/>
    <path d="M12 12v4M9 20h6M10 20l.5-4h3l.5 4"/>
  </Svg>);
export const SparkleIcon = (p) => (<Svg {...p}>
    <path d="M12 3.5 13.7 9l5.5 1.7-5.5 1.7L12 18l-1.7-5.6L4.8 10.7 10.3 9 12 3.5Z"/>
  </Svg>);
export const ArrowIcon = (p) => (<Svg {...p}>
    <path d="M5 12h13M13 6.5 18.5 12 13 17.5"/>
  </Svg>);
export const CheckIcon = (p) => (<Svg {...p}>
    <path d="m5 12.5 4.5 4.5L19 7.5"/>
  </Svg>);
export const CopyIcon = (p) => (<Svg {...p}>
    <rect x="9" y="9" width="11" height="11" rx="2"/>
    <path d="M15 6.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h.5"/>
  </Svg>);
export const MinusIcon = (p) => (<Svg {...p}>
    <path d="M5 12h14"/>
  </Svg>);
export const PlusIcon = (p) => (<Svg {...p}>
    <path d="M12 5v14M5 12h14"/>
  </Svg>);
export const ExternalIcon = (p) => (<Svg {...p}>
    <path d="M14 5h5v5M19 5l-7 7"/>
    <path d="M18 14.5V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3.5"/>
  </Svg>);
export const DownloadIcon = (p) => (<Svg {...p}>
    <path d="M12 4v10M8 11l4 4 4-4M5 19h14"/>
  </Svg>);
export const SpinnerIcon = (p) => (<Svg {...p} className={['animate-spin', p.className].filter(Boolean).join(' ')}>
    <path d="M12 3a9 9 0 1 0 9 9"/>
  </Svg>);
export const InfoIcon = (p) => (<Svg {...p}>
    <circle cx="12" cy="12" r="8.5"/>
    <path d="M12 11v5M12 8h.01"/>
  </Svg>);
export const GridIcon = (p) => (<Svg {...p}>
    <rect x="4" y="4" width="7" height="7" rx="1.5"/>
    <rect x="13" y="4" width="7" height="7" rx="1.5"/>
    <rect x="4" y="13" width="7" height="7" rx="1.5"/>
    <rect x="13" y="13" width="7" height="7" rx="1.5"/>
  </Svg>);
export const ListIcon = (p) => (<Svg {...p}>
    <path d="M4 7h16M4 12h16M4 17h10"/>
  </Svg>);
export const TranslateIcon = (p) => (<Svg {...p}>
    <path d="M4 6h9M8.5 6c0 4-1.8 7.5-4.5 9M6 11c1.5 2.4 3.6 3.9 6 4.5"/>
    <path d="m12.5 20 4-10 4 10M14 16.5h5"/>
  </Svg>);
export const GlobeIcon = (p) => (<Svg {...p}>
    <circle cx="12" cy="12" r="8.5"/>
    <path d="M3.5 12h17M12 3.5c2.2 2.3 3.3 5.2 3.3 8.5S14.2 18.2 12 20.5c-2.2-2.3-3.3-5.2-3.3-8.5S9.8 5.8 12 3.5Z"/>
  </Svg>);
export const HomeIcon = (p) => (<Svg {...p}>
    <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1v-8.5Z"/>
  </Svg>);
