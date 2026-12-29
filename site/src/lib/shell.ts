/** Kit shell settings shared by every page: header, sidebar groups, footer and card icons. */
import type { FooterProps, HeaderProps, LinkCardItem, NavItem, SidebarProps } from '@chirag127/oriz-astro';
import { orizFooter } from '@chirag127/oriz-brand';
import {
  AppWindowIcon,
  ContactIcon,
  CropIcon,
  EraserIcon,
  ImageDownIcon,
  QrCodeIcon,
  RefreshCwIcon,
  RotateCwIcon,
  ScalingIcon,
  ScanQrCodeIcon,
  ScanTextIcon,
  ShieldOffIcon,
  ShrinkIcon,
  TypeIcon,
} from 'lucide-react';
import { getTool, IMAGE_TOOLS, type ImageTool, toolHref } from './tools';

export const HOME_HREF = '/tools/images/';
export const SITE_NAME = 'Oriz Image Tools';

const link = (slug: string): NavItem => ({ label: getTool(slug).name, href: toolHref(slug) });

const GROUPS: { label: string; slugs: string[] }[] = [
  { label: 'Size', slugs: ['compress', 'compress-to-kb', 'resize'] },
  { label: 'Edit', slugs: ['crop', 'rotate', 'add-text', 'remove-background'] },
  { label: 'Convert and clean', slugs: ['convert', 'exif', 'favicon'] },
  { label: 'Photos and text', slugs: ['passport-photo', 'ocr'] },
  { label: 'QR codes', slugs: ['qr', 'qr-scan'] },
];

export const sidebar: SidebarProps = {
  label: 'Image tools',
  items: [{ label: 'All image tools', href: HOME_HREF }],
  groups: GROUPS.map((g) => ({ label: g.label, items: g.slugs.map(link) })),
};

const allTools: NavItem[] = IMAGE_TOOLS.map((t) => link(t.slug));
const navSlugs = ['compress', 'resize', 'convert'];

export const header: HeaderProps = {
  name: SITE_NAME,
  homeHref: HOME_HREF,
  nav: [{ label: 'Image tools', href: HOME_HREF }, ...navSlugs.map(link)],
  tools: [...allTools.filter((t) => !navSlugs.some((s) => t.href === toolHref(s))), { label: 'All Oriz tools', href: '/tools/' }],
  allLabel: 'Image tools home',
};

export const footer: FooterProps = {
  ...orizFooter,
  name: SITE_NAME,
  blurb: 'Free image tools that run in your browser. Your images are never uploaded.',
  sectionTitle: 'Image tools',
  links: allTools.slice(0, 7),
  toolsTitle: 'More image tools',
  tools: allTools.slice(7),
  more: [{ label: 'All Oriz tools', href: '/tools/' }],
  credit: 'Tools run on your device.',
};

const ICONS: Record<string, LinkCardItem['icon']> = {
  compress: ShrinkIcon,
  'compress-to-kb': ImageDownIcon,
  resize: ScalingIcon,
  crop: CropIcon,
  convert: RefreshCwIcon,
  'passport-photo': ContactIcon,
  'remove-background': EraserIcon,
  exif: ShieldOffIcon,
  ocr: ScanTextIcon,
  rotate: RotateCwIcon,
  'add-text': TypeIcon,
  qr: QrCodeIcon,
  'qr-scan': ScanQrCodeIcon,
  favicon: AppWindowIcon,
};

export function toolCard(tool: ImageTool): LinkCardItem {
  return { title: tool.name, href: toolHref(tool.slug), description: tool.tagline, icon: ICONS[tool.slug], arrow: true };
}
