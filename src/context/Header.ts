export interface NavLink {
  label: string;
  href: string;
}

export interface NavGroup {
  label: string;
  items: NavLink[];
}

export type NavEntry = NavLink | NavGroup;

export const navLinks: NavEntry[] = [
  { label: "خانه", href: "/" },
  { label: "بازار خودرو", href: "/market" },
  {
    label: "خدمات خودرو",
    items: [
      { label: "ثبت درخواست خودرو", href: "/vehicle-request" },
      { label: "طرح‌های ثبت‌نام و فروش", href: "/car-registration" },
      { label: "تحلیل بازار", href: "/market/analytics" },
    ],
  },
  { label: "نحوه کارکرد", href: "/#how-it-works" },
  { label: "فروشندگان", href: "/sellers" },
  // { label: "بلاگ", href: "/blog" },
  { label: "تماس با ما", href: "/contact" },
];
