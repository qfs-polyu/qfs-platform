/** A link in the header: where it leads and which `nav` message labels it. */
export type NavLink = {href: string; labelKey: string};

const PUBLIC_LINKS: NavLink[] = [
  {href: '/', labelKey: 'home'},
  {href: '/learn', labelKey: 'learn'},
  {href: '/assignments', labelKey: 'assignments'},
  {href: '/leaderboard', labelKey: 'leaderboard'},
  {href: '/me', labelKey: 'mine'}
];

/** The links shown in the header, in order. Administrators get the dashboard as a sixth. */
export function navLinks(admin: boolean): NavLink[] {
  return admin ? [...PUBLIC_LINKS, {href: '/admin', labelKey: 'admin'}] : PUBLIC_LINKS;
}
