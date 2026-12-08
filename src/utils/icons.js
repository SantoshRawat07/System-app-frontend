import {
  ShoppingBasket, Wheat, Users, Headset, BadgeCheck, Truck, Store, Package, HeartHandshake, Leaf, Apple, Milk, Wallet, Gift, ShieldCheck,
  Eye, Award, Scale, HandHeart, Smile, Star, Home, Handshake, Sprout, Warehouse, ClipboardCheck, Phone, Heart, Coins, Boxes, Utensils, Fish, Globe,
} from 'lucide-react';

export const ICONS = {
  ShoppingBasket, Wheat, Users, Headset, BadgeCheck, Truck, Store, Package, HeartHandshake, Leaf, Apple, Milk, Wallet, Gift, ShieldCheck,
  Eye, Award, Scale, HandHeart, Smile, Star, Home, Handshake, Sprout, Warehouse, ClipboardCheck, Phone, Heart, Coins, Boxes, Utensils, Fish, Globe,
};
// Icon of an objective card: the chosen one, else a default by position.
const OBJECTIVE_DEFAULTS = ['Sprout', 'Fish', 'Truck', 'Globe', 'Handshake'];
export const objectiveIcon = (o, i) => o?.icon || OBJECTIVE_DEFAULTS[i % OBJECTIVE_DEFAULTS.length];
export const ICON_NAMES = Object.keys(ICONS);
export const getIcon = (name) => ICONS[name] || Star;
