import { Bell, Gamepad2, Grid3x3, HandHeart, House, Lightbulb, Map as MapIcon, Medal, MessageCircle, ThumbsUp, Trophy } from 'lucide-react'

export const NAV_ITEMS = [
  { href: '/', label: 'Home', icon: House, description: '', inBar: true },
  { href: '/spelen', label: 'Spelen', icon: Gamepad2, description: 'Speel minigames en pak de top 10.', inBar: true },
  { href: '/bingo', label: 'Bingo', icon: Grid3x3, description: 'Volg de bingokaart live mee.', inBar: true },
  { href: '/meedoen', label: 'Meedoen', icon: Lightbulb, description: 'Bedenk een challenge voor de stream.', inBar: true },
  { href: '/stemmen', label: 'Stemmen', icon: ThumbsUp, description: 'Beslis mee in de live polls.', inBar: true },
  { href: '/ranglijst', label: 'Ranglijst', icon: Trophy, description: 'Zie wie de beste bedenkers zijn.', inBar: false },
  { href: '/volgen', label: 'Volgen', icon: Bell, description: 'Onze socials en live-meldingen.', inBar: false },
] as const

export const MORE_LINKS = [ { href: 'https://discord.gg/AFqCrefRhU', label: 'Discord', description: 'Join de Discord.', icon: MessageCircle },
  { href: '/kaart', label: 'GTA 6 kaart', description: 'Ontdek Leonida en vink plekken af.', icon: MapIcon },
  { href: '/ranglijst', label: 'Ranglijst', description: 'De beste bedenkers en de minigame top 10.', icon: Trophy },
  { href: '/ranglijst/eregalerij', label: 'Eregalerij', description: 'Alle challenges die we live haalden.', icon: Medal },
  { href: '/volgen', label: 'Volgen', description: 'Onze socials en live-meldingen.', icon: Bell },
  { href: '/volgen/doneren', label: 'Doneren', description: 'Kom in beeld met een vette animatie.', icon: HandHeart },
] as const

export const SUB_NAV = {
  spelen: [
    { href: '/spelen', label: 'Bobcat Jacht' },
    { href: '/spelen/stack-it', label: 'Stack It' },
    { href: '/spelen/gaaf-crush', label: 'Gaaf Crush' },
    { href: '/spelen/heist', label: 'Heist' },
  ],
  meedoen: [
    { href: '/meedoen', label: 'Insturen' },
  ],
  ranglijst: [
    { href: '/ranglijst', label: 'Toppers' },
    { href: '/ranglijst/eregalerij', label: 'Eregalerij' },
  ],
  volgen: [
    { href: '/volgen', label: 'Socials' },
    { href: '/volgen/doneren', label: 'Doneren' },
  ],
}
