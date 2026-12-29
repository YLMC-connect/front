import {
  ALargeSmall,
  ArrowLeftRight,
  Ban,
  Bell,
  BookOpen,
  Cake,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  CircleAlert,
  CircleCheck,
  CircleQuestionMark,
  Clock,
  DoorOpen,
  Ellipsis,
  Eye,
  EyeOff,
  FileText,
  Flag,
  Heart,
  HeartHandshake,
  House,
  ImagePlus,
  Inbox,
  Info,
  Gift,
  LayoutGrid,
  Sprout,
  Lock,
  LogOut,
  MapPin,
  Megaphone,
  Minus,
  Package,
  PenLine,
  Play,
  Plus,
  RefreshCw,
  RotateCcwClock,
  Search,
  SearchX,
  Send,
  Share,
  ShieldCheck,
  ShoppingBag,
  Star,
  Trash,
  TriangleAlert,
  User,
  UserMinus,
  UserPlus,
  Users,
  WifiOff,
  X,
  type LucideIcon,
  type LucideProps,
} from "lucide-react-native";

const iconMap = {
  add: Plus,
  "add-photo-alternate": ImagePlus,
  "text-size": ALargeSmall,
  "account-multiple": Users,
  "account-multiple-outline": Users,
  block: Ban,
  cake: Cake,
  calendar: CalendarDays,
  "book-open-page-variant": BookOpen,
  "book-open-page-variant-outline": BookOpen,
  campaign: Megaphone,
  check: Check,
  "check-circle": CircleCheck,
  "chevron-left": ChevronLeft,
  "chevron-right": ChevronRight,
  "expand-less": ChevronUp,
  "expand-more": ChevronDown,
  circle: Circle,
  "circle-outline": Circle,
  close: X,
  "delete-outline": Trash,
  description: FileText,
  "door-front": DoorOpen,
  edit: PenLine,
  "error-outline": CircleAlert,
  favorite: Heart,
  groups: Users,
  "hands-pray": HeartHandshake,
  "help-outline": CircleQuestionMark,
  history: RotateCcwClock,
  home: House,
  "home-outline": House,
  inbox: Inbox,
  info: Info,
  "inventory-2": Package,
  "ios-share": Share,
  lock: Lock,
  logout: LogOut,
  "menu-book": BookOpen,
  "more-horiz": Ellipsis,
  notifications: Bell,
  "outlined-flag": Flag,
  "person-outline": User,
  "person-remove": UserMinus,
  place: MapPin,
  play: Play,
  "prayer-apply": UserPlus,
  remove: Minus,
  schedule: Clock,
  search: Search,
  "search-off": SearchX,
  send: Send,
  shopping: ShoppingBag,
  "shopping-bag": ShoppingBag,
  "shopping-outline": ShoppingBag,
  star: Star,
  sync: RefreshCw,
  "sync-alt": ArrowLeftRight,
  "verified-user": ShieldCheck,
  visibility: Eye,
  apps: LayoutGrid,
  gift: Gift,
  volunteer: Sprout,
  "visibility-off": EyeOff,
  "warning-amber": TriangleAlert,
  "wifi-off": WifiOff,
} as const satisfies Record<string, LucideIcon>;

export type AppIconName = keyof typeof iconMap;

export interface AppIconProps extends Omit<LucideProps, "size"> {
  name: AppIconName;
  size?: number | string;
  weight?: "linear" | "bold";
  mirrored?: boolean;
}

export function AppIcon({
  name,
  weight = "linear",
  size = 24,
  color = "currentColor",
  strokeWidth,
  mirrored = false,
  style,
  ...props
}: AppIconProps) {
  const IconComponent = iconMap[name];
  if (!IconComponent) return null;

  const resolvedStrokeWidth = strokeWidth ?? (weight === "bold" ? 2.75 : 1.5);

  const resolvedStyle = mirrored
    ? [style, { transform: [{ scaleX: -1 }] }]
    : style;

  return (
    <IconComponent
      size={size}
      color={color}
      strokeWidth={resolvedStrokeWidth}
      style={resolvedStyle}
      {...props}
    />
  );
}
