import React from 'react';
import Archive from 'lucide-react-native/icons/archive';
import ArrowLeftRight from 'lucide-react-native/icons/arrow-left-right';
import ArrowUp from 'lucide-react-native/icons/arrow-up';
import Award from 'lucide-react-native/icons/award';
import BadgeCheck from 'lucide-react-native/icons/badge-check';
import Blocks from 'lucide-react-native/icons/blocks';
import Camera from 'lucide-react-native/icons/camera';
import Check from 'lucide-react-native/icons/check';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Clapperboard from 'lucide-react-native/icons/clapperboard';
import Ellipsis from 'lucide-react-native/icons/ellipsis';
import ExternalLink from 'lucide-react-native/icons/external-link';
import FileText from 'lucide-react-native/icons/file-text';
import Heart from 'lucide-react-native/icons/heart';
import House from 'lucide-react-native/icons/house';
import Image from 'lucide-react-native/icons/image';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import LockKeyhole from 'lucide-react-native/icons/lock-keyhole';
import Mail from 'lucide-react-native/icons/mail';
import MapPin from 'lucide-react-native/icons/map-pin';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import Mic from 'lucide-react-native/icons/mic';
import Music2 from 'lucide-react-native/icons/music-2';
import Newspaper from 'lucide-react-native/icons/newspaper';
import Pause from 'lucide-react-native/icons/pause';
import Pencil from 'lucide-react-native/icons/pencil';
import Play from 'lucide-react-native/icons/play';
import Plus from 'lucide-react-native/icons/plus';
import Radio from 'lucide-react-native/icons/radio';
import Search from 'lucide-react-native/icons/search';
import Send from 'lucide-react-native/icons/send';
import Share2 from 'lucide-react-native/icons/share-2';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import Square from 'lucide-react-native/icons/square';
import UserRound from 'lucide-react-native/icons/user-round';
import X from 'lucide-react-native/icons/x';
import Zap from 'lucide-react-native/icons/zap';

const icons = {
  add: Plus,
  award: Award,
  archive: Archive,
  badge: BadgeCheck,
  back: ChevronLeft,
  blocks: Blocks,
  forward: ChevronRight,
  camera: Camera,
  chats: MessageCircle,
  check: Check,
  comment: MessageCircle,
  feed: Newspaper,
  heart: Heart,
  hub: LayoutGrid,
  home: House,
  image: Image,
  lock: LockKeyhole,
  mail: Mail,
  map: MapPin,
  mic: Mic,
  music: Music2,
  more: Ellipsis,
  pause: Pause,
  play: Play,
  profile: UserRound,
  reels: Clapperboard,
  search: Search,
  send: Send,
  share: Share2,
  shield: ShieldCheck,
  sync: ArrowLeftRight,
  up: ArrowUp,
  close: X,
  external: ExternalLink,
  file: FileText,
  edit: Pencil,
  stop: Square,
  video: Clapperboard,
  zap: Zap,
  radio: Radio,
};

function MenceIcon({ name, color, size = 20, strokeWidth = 1.5, ...props }) {
  const Icon = icons[name];
  if (!Icon) {
    throw new Error(`Unknown Mence icon: ${name}`);
  }

  return <Icon color={color} size={size} strokeWidth={strokeWidth} {...props} />;
}

export default MenceIcon;
